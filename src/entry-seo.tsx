import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { App } from './app/App'
export function pages() {
  return [
    {
      path: '/',
      title: 'Andson Rocha | Portfólio',
      description:
        'Andson Rocha, graduando em Tecnologia da Informação na UFERSA. Projetos, experiências acadêmicas e estudos em desenvolvimento, design e tecnologia.',
      render: () => renderToString(createElement(App)),
    },
    {
      path: '/404',
      client: false,
      title: 'Página não encontrada | Andson Rocha',
      description: 'Esta página não existe.',
      render: () =>
        '<main><h1>Página não encontrada</h1><a href="/">Voltar ao portfólio</a></main>',
    },
  ]
}
