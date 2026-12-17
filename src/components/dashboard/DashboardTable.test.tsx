import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import DashboardTable from './DashboardTable';

/**
 * A tabela dos três painéis. O contrato que interessa provar:
 * a barra da página entra por `toolbar`, o vazio diz o que fazer,
 * e a linha não é clicável — quem abre a ficha é um botão.
 */

type Row = { id: string; nome: string; estado: string };

const rows: Row[] = [
  { id: '1', nome: 'Ana Silva', estado: 'PENDING' },
  { id: '2', nome: 'Bruno Tchipa', estado: 'APPROVED' },
];

const columns = [
  { key: 'nome', label: 'Nome' },
  { key: 'estado', label: 'Estado' },
];

describe('DashboardTable', () => {
  it('põe a barra da página no cabeçalho, sem inventar outra pesquisa', () => {
    render(
      <DashboardTable
        columns={columns}
        data={rows}
        toolbar={<button type="button">Filtrar por estado</button>}
      />,
    );

    expect(screen.getByRole('button', { name: 'Filtrar por estado' })).toBeInTheDocument();
    // uma só caixa de pesquisa — e nenhuma, porque esta tabela não a pediu
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });

  it('mostra valores simples quando a coluna não tem render', () => {
    render(<DashboardTable columns={columns} data={rows} />);

    expect(screen.getByRole('columnheader', { name: 'Nome' })).toBeInTheDocument();
    expect(screen.getByText('Ana Silva')).toBeInTheDocument();
    expect(screen.getByText('Bruno Tchipa')).toBeInTheDocument();
  });

  it('no vazio, diz o que fazer a seguir', () => {
    const onClear = vi.fn();
    render(
      <DashboardTable
        columns={columns}
        data={[]}
        emptyMessage="Nenhuma candidatura corresponde a este filtro."
        emptyHint="Mude o estado, ou apague a pesquisa."
        emptyAction={
          <button type="button" onClick={onClear}>
            Limpar filtros
          </button>
        }
      />,
    );

    expect(screen.getByText('Nenhuma candidatura corresponde a este filtro.')).toBeInTheDocument();
    expect(screen.getByText('Mude o estado, ou apague a pesquisa.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));
    expect(onClear).toHaveBeenCalled();
  });

  it('dá uma versão em cartões a ecrãs estreitos', () => {
    const { container } = render(
      <DashboardTable
        columns={columns}
        data={rows}
        stackBelow="xl"
        renderCard={(row) => <span>Cartão de {row.nome}</span>}
      />,
    );

    expect(screen.getByText('Cartão de Ana Silva')).toBeInTheDocument();
    // a tabela sai de cena abaixo de xl; os cartões fazem o mesmo acima
    expect(container.querySelector('.hidden.xl\\:block')).not.toBeNull();
    expect(container.querySelector('.xl\\:hidden')).not.toBeNull();
  });

  it('não torna a linha clicável', () => {
    const onOpen = vi.fn();
    render(
      <DashboardTable
        columns={[
          { key: 'nome', label: 'Nome' },
          {
            key: 'abrir',
            label: 'Acção',
            render: (row) => (
              <button type="button" onClick={onOpen}>
                Abrir {row.nome}
              </button>
            ),
          },
        ]}
        data={rows}
      />,
    );

    const cell = screen.getByText('Ana Silva').closest('td') as HTMLElement;
    fireEvent.click(cell);

    // clicar na célula não faz nada: não há atalho de rato sem equivalente de teclado
    expect(onOpen).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir Ana Silva' }));
    expect(onOpen).toHaveBeenCalled();
  });
});
