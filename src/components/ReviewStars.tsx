interface Props {
  average: number;
  count: number;
}

export function ReviewStars({ average, count }: Props) {
  if (count === 0) {
    return <span className="review review--empty">未評価</span>;
  }
  const filled = Math.round(average);
  return (
    <span className="review" aria-label={`5点中${average.toFixed(1)}点`}>
      <span className="review__stars" aria-hidden="true">
        {'★'.repeat(filled)}
        <span className="review__stars--off">{'★'.repeat(5 - filled)}</span>
      </span>
      <span className="review__score">{average.toFixed(1)}</span>
    </span>
  );
}
