'use client';

import { useEffect, useState } from 'react';

/** Diz se a imagem existe em /public (carrega primeiro, mostra depois). */
export function useImagemExiste(src?: string) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!src) return;
    const img = new Image();
    img.onload = () => setOk(true);
    img.onerror = () => setOk(false);
    img.src = src;
  }, [src]);
  return ok;
}

/** Imagem que só aparece se o arquivo já foi colocado em /public — sem ícone de imagem quebrada. */
export function Foto({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  const existe = useImagemExiste(src);
  if (!src || !existe) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={className} />;
}
