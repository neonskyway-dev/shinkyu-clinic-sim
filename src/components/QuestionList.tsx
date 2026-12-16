import type { InterviewQuestion } from '../types/patient';

interface Props {
  questions: InterviewQuestion[];
  /** 新しく出てきた質問（強調表示） */
  newIds: ReadonlySet<string>;
  onAsk: (questionId: string) => void;
}

export function QuestionList({ questions, newIds, onAsk }: Props) {
  if (questions.length === 0) {
    return <p className="muted question-list__empty">聞けることはすべて聞きました。</p>;
  }
  return (
    <ul className="question-list">
      {questions.map((q) => (
        <li key={q.id}>
          <button type="button" className="question" onClick={() => onAsk(q.id)}>
            <span className="question__text">{q.prompt}</span>
            {newIds.has(q.id) && <span className="question__new">新しい質問</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
