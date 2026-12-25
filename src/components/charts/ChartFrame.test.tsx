import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ChartFrame from './ChartFrame';

/**
 * Um gráfico no painel tem de servir quem não o vê.
 *
 * Estes testes fixam as três promessas da moldura: o mesmo dado existe em
 * tabela, «sem dados» é uma frase e não um eixo a zero, e a legenda diz o que
 * cada cor é.
 */

describe('ChartFrame', () => {
  it('mostra os números por baixo do desenho, a pedido', async () => {
    const user = userEvent.setup();
    render(
      <ChartFrame
        title="Entradas por dia"
        summary="Segunda: 3 sessões"
        table={{
          columns: ['Dia', 'Sessões'],
          rows: [
            ['02 dez', 3],
            ['03 dez', 5],
          ],
        }}
      >
        <div data-testid="desenho" />
      </ChartFrame>,
    );

    expect(screen.getByRole('heading', { name: 'Entradas por dia' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /ver os números/i }));

    const table = screen.getByRole('table');
    expect(table).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Sessões' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '5' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /esconder os números/i })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('troca o desenho por uma explicação quando não há dados', () => {
    render(
      <ChartFrame
        title="Aulas"
        empty={{ message: 'Sem aulas registadas', hint: 'Aparecem depois da primeira aula.' }}
      >
        <div data-testid="desenho" />
      </ChartFrame>,
    );

    expect(screen.getByText('Sem aulas registadas')).toBeInTheDocument();
    expect(screen.getByText('Aparecem depois da primeira aula.')).toBeInTheDocument();
    expect(screen.queryByTestId('desenho')).not.toBeInTheDocument();
  });

  it('descreve cada cor na legenda, para não depender da cor', () => {
    render(
      <ChartFrame
        title="Sessões e páginas"
        legend={[
          { label: 'Sessões', color: '#A16207' },
          { label: 'Páginas', color: '#2C3B5A' },
        ]}
      >
        <div />
      </ChartFrame>,
    );

    const legend = screen.getByRole('list');
    expect(legend).toHaveTextContent('Sessões');
    expect(legend).toHaveTextContent('Páginas');
  });

  it('anuncia o resumo do gráfico a quem usa leitor de ecrã', () => {
    render(
      <ChartFrame title="Horas" summary="Hora de maior uso: 20h">
        <div />
      </ChartFrame>,
    );

    expect(screen.getByText('Hora de maior uso: 20h')).toBeInTheDocument();
  });
});
