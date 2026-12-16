interface Props {
  name: string;
  size?: 'md' | 'lg';
}

/** 画像素材の代わりに、姓の一文字を落ち着いた円形バッジで表示する。 */
export function PatientAvatar({ name, size = 'md' }: Props) {
  return (
    <span className={`avatar avatar--${size}`} aria-hidden="true">
      {name.charAt(0)}
    </span>
  );
}
