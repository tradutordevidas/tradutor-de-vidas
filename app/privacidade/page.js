export default function Privacidade() {
  return (
    <main className="wrap article">
      <a href="/">← Voltar</a>
      <h1>Privacidade</h1>
      <div className="body" style={{ fontSize: 17 }}>
        {`Este site registra, de forma agregada, quantas vezes cada texto foi aberto e a localização aproximada do acesso (cidade, estado e país estimados a partir do endereço IP), além do tipo de aparelho e de onde o visitante veio (por exemplo, WhatsApp, Instagram ou Google).

Não guardamos o seu IP em texto puro, não pedimos a sua localização exata por GPS e não vendemos nem compartilhamos esses dados. As estatísticas servem apenas para o autor saber de onde os textos estão sendo lidos.

Se quiser a remoção de algum registro, fale com o autor pelo canal em que você recebeu o link deste site.`}
      </div>
    </main>
  );
}
