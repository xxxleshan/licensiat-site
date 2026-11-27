import { Link, useParams } from 'react-router-dom';

export default function OrderSuccess() {
  const { id } = useParams();
  return (
    <main className="center">
      <div className="card success">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#1E7A46" strokeWidth="2" aria-hidden="true">
          <circle cx="12" cy="12" r="10" /><path d="M7 12l3 3 7-7" />
        </svg>
        <h1 className="h2">Заказ № {id} отправлен</h1>
        <p className="muted">Заявка ушла администратору. Менеджер свяжется с вами по телефону для подтверждения.</p>
        <Link to="/" className="btn btn--primary">В каталог</Link>
      </div>
    </main>
  );
}
