"use client";

import { useState } from "react";

// Botão discreto ao lado do título de cada texto. Ao tocar, abre as opções
// de apoio. Os destinos vêm das variáveis de ambiente na Vercel:
// NEXT_PUBLIC_PAYPAL_LINK, NEXT_PUBLIC_PIX_KEY, NEXT_PUBLIC_BTC_ADDRESS,
// NEXT_PUBLIC_LIGHTNING_ADDRESS. Opção sem variável configurada não aparece.
export default function DonateButton() {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const paypal =
    process.env.NEXT_PUBLIC_PAYPAL_LINK ||
    "https://www.paypal.com/qrcodes/p2pqrc/R7S779W2U8MYE";
  const pix =
    process.env.NEXT_PUBLIC_PIX_KEY || "71231bfc-4c13-464c-aba6-234fff919819";
  const btc = process.env.NEXT_PUBLIC_BTC_ADDRESS;
  const lightning = process.env.NEXT_PUBLIC_LIGHTNING_ADDRESS;

  if (!paypal && !pix && !btc && !lightning) return null;

  async function copy(label, value) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(""), 2500);
    } catch {}
  }

  return (
    <>
      <button
        type="button"
        className="donate-pill"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        }}
        aria-label="Apoiar o autor"
        title="Apoiar o autor"
      >
        ♡ apoiar
      </button>

      {open && (
        <div className="donate-overlay" onClick={() => setOpen(false)}>
          <div className="donate-modal" onClick={(e) => e.stopPropagation()}>
            <button className="donate-close" onClick={() => setOpen(false)} aria-label="Fechar">
              ×
            </button>
            <h2>Este texto te tocou?</h2>
            <p>
              Os textos são gratuitos. Se quiser apoiar o autor com qualquer
              valor, de qualquer lugar do mundo, escolha como:
            </p>
            <img
              src="/paypal-qr.svg"
              alt="QR Code do PayPal do autor"
              width={180}
              height={180}
              style={{ borderRadius: 12, marginTop: 16 }}
            />
            <div className="donate-options">
              {paypal && (
                <a className="btn" href={paypal} target="_blank" rel="noreferrer">
                  Apoiar pelo PayPal
                </a>
              )}
              {pix && (
                <button className="secondary" onClick={() => copy("pix", pix)}>
                  {copied === "pix" ? "Chave Pix copiada ✓" : "Copiar chave Pix"}
                </button>
              )}
              {btc && (
                <button className="secondary" onClick={() => copy("btc", btc)}>
                  {copied === "btc" ? "Endereço BTC copiado ✓" : "Copiar endereço Bitcoin"}
                </button>
              )}
              {lightning && (
                <button className="secondary" onClick={() => copy("ln", lightning)}>
                  {copied === "ln" ? "Lightning copiado ✓" : "Copiar Lightning ⚡"}
                </button>
              )}
            </div>
            {btc && <p className="muted donate-address">{btc}</p>}
          </div>
        </div>
      )}
    </>
  );
}
