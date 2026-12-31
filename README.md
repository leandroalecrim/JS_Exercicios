# Exercícios

Controle de exercícios pessoal: grupos e exercícios personalizáveis, por tempo ou por repetições, com meta de séries por dia. As séries zeram a cada novo dia e nenhum histórico é guardado. Os dados ficam só no navegador (`localStorage`).

Não há instalação nem build: abra o `index.html`.

## Estrutura

| Arquivo | Responsabilidade |
| --- | --- |
| `index.html` | Página e ordem de carga dos scripts |
| `style.css` | Aparência; o bloco "CELULAR" no fim ajusta para telas pequenas |
| `js/storage.js` | Estado, `localStorage` e virada do dia |
| `js/exercises.js` | Regras de grupos e exercícios |
| `js/timer.js` | Cronômetro e aviso de término |
| `js/form.js` | Cadastro e edição |
| `js/render.js` | Desenho da lista |
| `script.js` | Liga os botões às ações e inicia o app |
| `tests/` | Testes automatizados |

Os scripts compartilham o mesmo escopo global, então a ordem no `index.html` importa.

## Testes

Com Node.js 20 ou mais novo: `npm test`
