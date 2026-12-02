# Automação Facebook

Painel web para automatizar ações no Facebook em uma sessão real do navegador (Playwright).

## Funções

| Tarefa | Parâmetro |
| --- | --- |
| Scroll no Feed | duração (seg) |
| Curtir Posts | quantidade |
| Reagir a Posts (Amei, Haha, Uau...) | quantidade |
| Assistir Stories | quantidade |
| Visitar Perfis de amigos | quantidade |
| Aceitar Amizades pendentes | — |
| Seguir Páginas sugeridas | quantidade |
| Marketplace (explorar itens) | duração (seg) |
| Comentar (textos configuráveis) | quantidade |
| Adicionar Amigos sugeridos | quantidade |
| Compartilhar publicações | quantidade |

Cada tarefa usa um valor aleatório dentro do intervalo `min a max`. Também é possível
configurar o intervalo entre ações e executar as tarefas em ordem aleatória.

## Como usar

Requer Node.js 20+.

```bash
npm install        # também baixa o Chromium do Playwright
npm run dev        # painel em http://localhost:5173 (API em :3001)
```

1. Clique em **Abrir navegador / Login** e faça login no Facebook na janela aberta
   (a sessão fica salva em `data/browser-profile`).
2. Ative as tarefas desejadas e ajuste os intervalos (salvo automaticamente em `data/config.json`).
3. Clique em **Iniciar**. Acompanhe o progresso no registro de atividades; **Parar** interrompe a execução.

Produção: `npm run build && npm start` (painel e API em http://localhost:3001).

## Estrutura

- `shared/tasks.ts` – definição das tarefas e tipos compartilhados
- `server/` – API Express, controle do navegador e execução das tarefas
- `server/actions/` – implementação de cada ação no Facebook
- `src/` – painel React

## Observações

- Os seletores usam os rótulos de acessibilidade do Facebook em português e inglês; se o
  Facebook mudar a interface, ajuste `server/actions/index.ts`.
- Automação de ações pode violar os Termos de Uso do Facebook e levar a bloqueios da conta. Use com moderação.
