-- Contador das solicitações (nominations.sequence_number) ficou em 23 após a cópia dos dados,
-- com números já usados até 208 → erro de duplicidade ao concluir/cancelar.
-- Acerta o contador para o maior número usado (o próximo será max+1). Sem rollback necessário
-- (só avança o contador; voltar atrás recriaria o erro).
select setval(
  'mysteptime.nominations_sequence_seq',
  greatest(
    (select coalesce(max(sequence_number), 0) from mysteptime.nominations),
    (select last_value from mysteptime.nominations_sequence_seq)
  ),
  true
);
