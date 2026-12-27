import { KUALITAS, type Kualitas } from "../dunia/kualitas.ts";
import { bukaKertas } from "./kertas.ts";
import { unsur } from "./unsur.ts";

export type Pengaturan = {
  bacaGrafis: () => Kualitas;
  pilihGrafis: (nilai: Kualitas) => void;
  bacaBisu: () => boolean;
  pilihBisu: (bisu: boolean) => void;
};

const KETERANGAN: Record<Kualitas, string> = {
  hemat: "Paling lancar, tanpa bayangan",
  seimbang: "Bayangan dan rumput secukupnya",
  tinggi: "Paling tajam, untuk perangkat kencang",
};

/** Isi lembar Pengaturan. Perubahannya langsung terlihat dan terdengar, tanpa tombol simpan. */
export function bukaPengaturan({ bacaGrafis, pilihGrafis, bacaBisu, pilihBisu }: Pengaturan): void {
  const pilihan = (Object.keys(KUALITAS) as Kualitas[]).map((nilai) => {
    const bulat = unsur("input", { type: "radio", name: "grafis", value: nilai });
    bulat.checked = nilai === bacaGrafis();
    bulat.addEventListener("change", () => pilihGrafis(nilai));
    return unsur("label", { class: "pilihan" }, bulat, unsur("span", {}, unsur("b", {}, KUALITAS[nilai].nama), ` ${KETERANGAN[nilai]}`));
  });
  const suara = unsur("input", { type: "checkbox" });
  suara.checked = !bacaBisu();
  suara.addEventListener("change", () => pilihBisu(!suara.checked));
  bukaKertas("Pengaturan", [
    unsur("label", { class: "pilihan" }, suara, unsur("b", {}, "Suara")),
    unsur("fieldset", {}, unsur("legend", {}, "Grafis"), ...pilihan),
  ]);
}

export function tombolPengaturan(pengaturan: Pengaturan): HTMLButtonElement {
  const tombol = unsur("button", { class: "tombol-biasa", type: "button" }, "Pengaturan");
  tombol.addEventListener("click", () => bukaPengaturan(pengaturan));
  return tombol;
}
