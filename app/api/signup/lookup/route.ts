import { NextResponse } from 'next/server';

import { db } from '@/db/client';
import { validarNIFAngolano } from '@/lib/utils';

/**
 * Consulta pública usada no registo: valida o NIF angolano e devolve o nome
 * da empresa. A fonte preferencial é a AGT (via nif.ao), para que o nome
 * seja obtido de forma autoritativa e imutável. Se a chave da AGT não
 * estiver configurada ou a consulta falhar, recorre à base local do Kima.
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

  // 1) Tentativa via AGT (nif.ao) — fonte autoritativa
  const agtKey = process.env.NIF_AO_API_KEY;
  if (agtKey) {
    try {
      const response = await fetch(
        `https://api.nif.ao/v1/taxpayers/${encodeURIComponent(nif)}`,
        { headers: { Authorization: `Bearer ${agtKey}` } }
      );
      if (response.ok) {
        const data = (await response.json()) as { name?: string; status?: string };
        if (data?.name) {
          return NextResponse.json({
            found: true,
            name: data.name,
            source: 'agt',
          });
        }
      }
    } catch (error) {
      console.error('[API /signup/lookup] AGT:', error);
    }
  }

  // 2) Recurso local: empresa já registada no Kima
  try {
    const { data, error } = await db
      .schema('public')
      .from('companies')
      .select('name')
      .eq('nif', nif)
      .maybeSingle();

    if (error) throw error;

    if (data?.name) {
      return NextResponse.json({
        found: true,
        name: data.name,
        source: 'local',
      });
    }

    return NextResponse.json({ found: false, name: null });
  } catch (error: unknown) {
    console.error('[API /signup/lookup]', error);
    return NextResponse.json(
      { error: 'Não foi possível consultar o NIF. Tente novamente.' },
      { status: 500 }
    );
  }
}
