export default function Thread({ messages, parentId, parentLabel }) {
  return (
    <div>
      {messages?.map((m) => {
        const family = m.sender_id === parentId;
        return (
          <div key={m.id} className={`msg ${family ? 'family' : 'school'}`}>
            <small>{family ? parentLabel : 'School'} · {new Date(m.created_at).toLocaleString('en-NG', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</small>
            <p>{m.body}</p>
          </div>
        );
      })}
    </div>
  );
}
