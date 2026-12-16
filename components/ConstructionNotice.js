import DonateButton from "./DonateButton";

// Aviso para livro/texto ainda incompleto.
export default function ConstructionNotice({ what = "Este livro" }) {
  return (
    <div className="construction">
      <span>
        🚧 <b>Em construção.</b> {what} ainda está sendo escrito — nos apoie
        nessa iniciativa, financeiramente ou enviando uma página.
      </span>
      <DonateButton />
    </div>
  );
}
