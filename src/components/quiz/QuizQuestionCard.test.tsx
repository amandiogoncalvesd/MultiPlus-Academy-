import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import QuizQuestionCard from './QuizQuestionCard';

/**
 * O professor publicava uma maquete; o aluno via outra coisa. Este componente é
 * a resposta a isso: a pré-visualização do construtor e a pergunta do aluno são
 * o mesmo código, por isso o que se prova é o comportamento de cada modo.
 */

const question = {
  question: 'Qual é a capital de Angola?',
  options: ['Luanda', 'Huambo', 'Benguela'],
  correctAnswer: 0,
};

describe('QuizQuestionCard', () => {
  it('responde: a escolha fica marcada e é comunicada', () => {
    const onSelect = vi.fn();
    render(<QuizQuestionCard question={question} index={0} total={3} mode="answer" selected={1} onSelect={onSelect} />);

    const options = screen.getAllByRole('button');
    expect(options).toHaveLength(3);
    expect(options[1]).toHaveAttribute('aria-pressed', 'true');
    expect(options[0]).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(options[2]);
    expect(onSelect).toHaveBeenCalledWith(2);
  });

  it('revê: marca a certa a verde e a errada a vermelho, sem deixar mexer', () => {
    render(<QuizQuestionCard question={question} index={0} total={3} mode="review" selected={1} />);

    const [certa, escolhida] = screen.getAllByRole('button');
    expect(certa.className).toMatch(/border-success/);
    expect(escolhida.className).toMatch(/border-danger-700/);
    expect(certa).toBeDisabled();
    expect(escolhida).toBeDisabled();
  });

  it('prevê: o professor clica e vê o que o aluno vê, sem gravar nada', () => {
    const onSelect = vi.fn();
    render(
      <QuizQuestionCard question={question} index={1} total={3} mode="preview" onSelect={onSelect} />,
    );

    expect(screen.getByText(/Pré-visualização · 2\/3/)).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole('button')[2]);
    expect(screen.getAllByRole('button')[2]).toHaveAttribute('aria-pressed', 'true');
    // a pré-visualização não escreve no questionário do professor
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('mostra a opção em branco em vez de um botão vazio', () => {
    render(
      <QuizQuestionCard
        question={{ question: 'Pergunta', options: ['A', ''], correctAnswer: 0 }}
        index={0}
        total={1}
        mode="answer"
      />,
    );

    expect(screen.getByText('Opção em branco')).toBeInTheDocument();
  });
});
