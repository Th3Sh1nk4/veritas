import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { AuthProvider, cleanOcrText, ImageTextReader, PreferencesProvider, type Recognizer } from "./index";

const image = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });

function renderReader(recognize: Recognizer, onVerify = vi.fn()) {
  const { container } = render(
    <PreferencesProvider>
      <AuthProvider setup={{ status: "missing" }}>
        <ImageTextReader image={image} recognize={recognize} onVerify={onVerify} />
      </AuthProvider>
    </PreferencesProvider>,
  );
  return Object.assign(onVerify, { container });
}

describe("limpieza del texto reconocido", () => {
  it("une palabras partidas con guion y quita espacios y líneas sobrantes", () => {
    expect(cleanOcrText("El Gobier-\nno aprobó  la\n\n\n\nley \r\n")).toBe("El Gobierno aprobó la\n\nley");
    expect(cleanOcrText("Castilla-\nLa Mancha")).toBe("Castilla-\nLa Mancha");
  });
});

describe("lector de texto en imágenes", () => {
  it("muestra el progreso y después el texto editable, y lo envía a verificar", async () => {
    let finish!: (v: { text: string; confidence: number }) => void;
    const recognize: Recognizer = (_img, onProgress) => {
      onProgress?.(40);
      return new Promise((r) => (finish = r));
    };
    const onVerify = renderReader(recognize);
    expect(await screen.findByRole("status")).toHaveTextContent("40 %");
    finish({ text: "El paro bajó al 10,5 %", confidence: 91 });
    const box = await screen.findByLabelText("Texto para verificar");
    expect(box).toHaveValue("El paro bajó al 10,5 %");
    expect(screen.getByText(/la imagen no ha salido de él/)).toBeInTheDocument();
    expect(screen.queryByText(/poco fiable/)).not.toBeInTheDocument();
    await userEvent.clear(box);
    await userEvent.type(box, "El paro bajó al 10,6 %");
    await userEvent.click(screen.getByRole("button", { name: "Verificar este texto" }));
    expect(onVerify).toHaveBeenCalledWith("El paro bajó al 10,6 %");
  });

  it("avisa si la lectura es poco fiable", async () => {
    renderReader(async () => ({ text: "Txto borros0", confidence: 35 }));
    expect(await screen.findByText(/poco fiable \(confianza del 35 %\)/)).toBeInTheDocument();
  });

  it("si no hay texto lo dice y no deja verificar vacío", async () => {
    renderReader(async () => ({ text: "", confidence: 0 }));
    expect(await screen.findByText(/No se ha encontrado texto/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Verificar este texto" })).toBeDisabled();
  });

  it("si el motor falla lo explica y permite reintentar", async () => {
    const recognize = vi.fn<Recognizer>().mockRejectedValueOnce(new Error("x")).mockResolvedValueOnce({ text: "Hola", confidence: 90 });
    renderReader(recognize);
    expect(await screen.findByRole("alert")).toHaveTextContent(/No se ha podido|no ha podido abrir/);
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByLabelText("Texto para verificar")).toHaveValue("Hola");
  });

  it("sin problemas de accesibilidad detectables", async () => {
    const { container } = renderReader(async () => ({ text: "Texto", confidence: 50 }));
    await screen.findByLabelText("Texto para verificar");
    const results = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(results.violations).toEqual([]);
  });
});
