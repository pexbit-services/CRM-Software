import LottieLoader from './LottieLoader';

export default function LoadingSpinner({ className = '' }) {
  return (
    <div className={`flex justify-center items-center py-12 ${className}`}>
      <LottieLoader />
    </div>
  );
}
