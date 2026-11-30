-- Cancelar/concluir solicitação dava "duplicate key value violates unique constraint
-- nominations_sequence_number_key" (2026-11-25).
-- Causa: na migração para o Supabase novo (schema mysteptime), os dados foram copiados mas o
-- contador nominations_sequence_seq não foi acertado — o script só acerta sequências "donas" de
-- uma coluna (OWNED BY), e esta é avulsa. Ele recomeçou do 1 e passou a sortear números que já
-- pertencem a outras solicitações.
-- 1) Acerta o contador para o maior número já usado.
-- 2) O trigger passa a pular número já ocupado (SECURITY DEFINER para enxergar todas as
--    solicitações, sem depender do RLS de quem está cancelando).

SELECT setval(
  'mysteptime.nominations_sequence_seq',
  GREATEST((SELECT COALESCE(MAX(sequence_number), 0) FROM mysteptime.nominations), 1)
);

CREATE OR REPLACE FUNCTION mysteptime.assign_nomination_sequence()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = mysteptime, public, extensions
AS $$
DECLARE
  v_n INTEGER;
BEGIN
  IF NEW.current_status = 'equipe_formada' AND NEW.sequence_number IS NULL THEN
    LOOP
      v_n := nextval('mysteptime.nominations_sequence_seq');
      EXIT WHEN NOT EXISTS (
        SELECT 1 FROM mysteptime.nominations WHERE sequence_number = v_n AND id <> NEW.id
      );
    END LOOP;
    NEW.sequence_number := v_n;
  END IF;
  RETURN NEW;
END;
$$;
