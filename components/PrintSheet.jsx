'use client';

import { Printer } from 'lucide-react';

export default function PrintSheet() {
  return (
    <button type="button" onClick={() => window.print()}>
      <Printer size={17} aria-hidden="true" /> Imprimir o guardar PDF
    </button>
  );
}
