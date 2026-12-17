import { NextResponse } from 'next/server';

import { db } from '@/db/client';
import { validarNIFAngolano } from '@/lib/utils';

/**
 * Consulta pública usada no registo: valida o NIF angolano e devolve o nome
 * da empresa já registada no Kima Hub, quando existir.
 */
export async function GET(request: Request) {
  const nif = (new URL(request.url).searchParams.get('nif') || '')
    .trim()
    .toUpperCase();

  const validacao = validarNIFAngolano(nif);
  if (!validacao.valido) {
    return NextResponse.json(
      { error: validacao.mensagem || 'NIF inválido.' },
      { status: 400 }
    );
  }

  try {
    const { data, error } = await db
      .schema('public')
      .from('companies')
      .select('name')
      .eq('nif', nif)
      .maybeSingle();

    if (error) throw error;

    return NextResponse.json({
      found: Boolean(data),
      name: data?.name || null,
    });
  } catch (error: unknown) {
    console.error('[API /signup/lookup]', error);
    return NextResponse.json(
      { error: 'Não foi possível consultar o NIF. Tente novamente.' },
      { status: 500 }
    );
  }
}
