import useLottie from '../../hooks/useLottie';

const loadAnimation = () => import('../../assets/cat.json');

export default function CatAnimation() {
  const box = useLottie(loadAnimation);
  return <div ref={box} className="empty-cat" aria-hidden="true" />;
}
