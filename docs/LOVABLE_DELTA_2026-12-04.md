# Delta do Lovable — 25/11 a 04/12/2026

## O que aconteceu
O redirecionamento do app antigo (`mysteptime.lovable.app` → Intranet) ficou pronto no Lovable em 24/11, mas não foi publicado.
Usuários com link salvo continuaram gravando no Lovable (sobretudo Nomeações).

## 04/12/2026
1. **Redirecionamento publicado** no Lovable. Qualquer página de `mysteptime.lovable.app` vai para
   `https://intranet.step-og.com/intranet/offshore/mysteptime`. Testado com `/admin/nominations`.
   Banco, tabelas e funções do Lovable não foram alterados.
2. **Levantamento**, só com leitura, no SQL editor do Lovable. Considera o que foi gravado depois de 24/11 19:00 UTC, ponto em que o delta anterior (`lovable_delta_1124`) já tinha sido importado.
   - Nomeações: 56 novas e 44 alteradas (37 mais recentes no Lovable). PMs: Sandro Manhães, Sérgio Junior, Álvaro Moura, Rafael Brandão, Ruan Araújo, Marcos Pimentel, Rodrigo Quintão, Natan Oliveira.
   - Ligadas a essas nomeações: 11 indicados (`nomination_nominees`) e 237 registros de `nomination_status_history`.
   - 3 equipes fixas (`nomination_fixed_teams`).
   - Gravações automáticas no Lovable, sem ação de usuário, que **não** foram trazidas: `notifications`, `planejamento_embarque_snapshots` e `flow_track_events`.
   - Sem gravação depois de 24/11: Planejamento de Embarque, colaboradores, embarques, transportes, BMs e custos.
3. **Importação aplicada** em `mysteptime`. Antes, ensaio em transação com ROLLBACK. Aplicada com `supabase db query --remote`.
   - Entraram as linhas novas e as que estavam mais recentes no Lovable (93 nomeações). As 7 mais recentes no banco novo foram mantidas.
   - A importação rodou com `session_replication_role = replica`, sem gatilhos. Por isso não houve e-mail, aviso à logística, evento Flow Track nem renumeração.
   - `sequence_number`: mantida a numeração do banco novo. Uma nomeação com número só no Lovable recebe o próximo da sequência. Resultado: 0 números duplicados, sequência em 232.
   - Os arquivos com dados pessoais (JSON extraído e SQL gerado) ficaram fora do repositório, apenas no ambiente local da sessão.

## Rollback
O estado das 37 alteradas antes da importação não foi salvo. Para reverter:
- Apagar as 56 nomeações criadas depois de 24/11 19:00 UTC que vieram do Lovable, com seus indicados e histórico.
- Reaplicar a versão anterior das alteradas a partir do backup diário do Supabase de 04/12.

## Pendências
- Alguma integração (provavelmente Flow Track) ainda grava eventos no endpoint do Lovable. Apontar para o sistema novo.
