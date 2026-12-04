-- Đề 01: on-time flag, purposes, partner lines, reminder log, metrics. All rows are scoped to auth.uid().

-- On-time flag lives on the completion row.
ALTER TABLE public.quest_completions
  ADD COLUMN recorded_due_on TEXT,
  ADD COLUMN on_time BOOLEAN;

-- Purposes: up to 3 per player, name up to 40 characters.
CREATE TABLE public.purposes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 40),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX idx_purposes_name ON public.purposes (player_id, lower(btrim(name)));

CREATE FUNCTION public.enforce_purpose_limit() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF (SELECT count(*) FROM public.purposes WHERE player_id = NEW.player_id) >= 3 THEN
    RAISE EXCEPTION 'purpose_limit' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER purposes_limit BEFORE INSERT ON public.purposes
  FOR EACH ROW EXECUTE FUNCTION public.enforce_purpose_limit();

-- One purpose per quest; deleting a purpose returns its quests to none.
CREATE TABLE public.quest_purposes (
  quest_id UUID PRIMARY KEY REFERENCES public.quests (id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  purpose_id UUID NOT NULL REFERENCES public.purposes (id) ON DELETE CASCADE
);

-- Partner line cache. Lines keep {{name}}/{{quest}}/{{purpose}} placeholders, so they hold no personal data.
CREATE TABLE public.partner_lines (
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  class_id TEXT NOT NULL,
  situation TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('vi', 'en')),
  line TEXT NOT NULL CHECK (char_length(line) <= 90),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, class_id, situation, language)
);

-- One reminder per quest + situation.
CREATE TABLE public.reminder_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  quest_id UUID REFERENCES public.quests (id) ON DELETE CASCADE,
  situation TEXT NOT NULL,
  source TEXT NOT NULL CHECK (source IN ('ai', 'static')),
  scheduled_for TIMESTAMPTZ,
  shown_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  opened_at TIMESTAMPTZ
);
CREATE UNIQUE INDEX idx_reminder_log_once
  ON public.reminder_log (player_id, quest_id, situation)
  WHERE quest_id IS NOT NULL;

-- Experiment metrics: time to see / tap a due-soon quest.
CREATE TABLE public.deadline_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  event TEXT NOT NULL CHECK (event IN ('deadline_seen', 'deadline_opened')),
  elapsed_ms INTEGER NOT NULL CHECK (elapsed_ms >= 0),
  cohort TEXT NOT NULL CHECK (cohort IN ('control', 'feature')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_deadline_metrics_player ON public.deadline_metrics (player_id);

-- LLM quota, called by the Edge Function with the user's JWT.
CREATE TABLE public.partner_usage (
  player_id UUID NOT NULL REFERENCES public.players (id) ON DELETE CASCADE,
  day DATE NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (player_id, day)
);

CREATE FUNCTION public.consume_partner_quota(max_calls INTEGER) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE used INTEGER;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  INSERT INTO public.partner_usage (player_id, day, calls)
  VALUES (auth.uid(), current_date, 1)
  ON CONFLICT (player_id, day) DO UPDATE SET calls = public.partner_usage.calls + 1
  RETURNING calls INTO used;
  RETURN used <= max_calls;
END;
$$;
REVOKE ALL ON FUNCTION public.consume_partner_quota(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_partner_quota(INTEGER) TO authenticated;

-- RLS
ALTER TABLE public.purposes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quest_purposes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reminder_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deadline_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.partner_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY purposes_all ON public.purposes FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
-- WITH CHECK also requires the quest and the purpose to belong to the caller.
CREATE POLICY quest_purposes_all ON public.quest_purposes FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id)
  WITH CHECK (
    (SELECT auth.uid()) = player_id
    AND EXISTS (SELECT 1 FROM public.quests q WHERE q.id = quest_id AND q.player_id = (SELECT auth.uid()))
    AND EXISTS (SELECT 1 FROM public.purposes p WHERE p.id = purpose_id AND p.player_id = (SELECT auth.uid()))
  );
CREATE POLICY partner_lines_all ON public.partner_lines FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY reminder_log_all ON public.reminder_log FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
CREATE POLICY deadline_metrics_all ON public.deadline_metrics FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = player_id) WITH CHECK ((SELECT auth.uid()) = player_id);
-- partner_usage has no policy: only consume_partner_quota touches it.

GRANT SELECT, INSERT, UPDATE, DELETE ON public.purposes, public.quest_purposes,
  public.partner_lines, public.reminder_log, public.deadline_metrics TO authenticated;
