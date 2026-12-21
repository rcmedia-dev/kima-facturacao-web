import { NextResponse } from 'next/server';

export const maxDuration = 30;

import { db } from '@/db/client';
import { validarNIFAngolano } from '@/lib/utils';

// Agente HTTPS que aceita o certificado do portal da AGT (cadeia incompleta).
let agtDispatcher: unknown = undefined;
async function getAgtDispatcher() {
  if (agtDispatcher) return agtDispatcher;
  try {
    const { Agent } = await import('undici');
    agtDispatcher = new Agent({ connect: { rejectUnauthorized: false } });
  } catch {
    agtDispatcher = undefined;
  }
  return agtDispatcher;
}

const AGT_PORTAL = 'https://portaldocontribuinte.minfin.gov.ao/consultar-headNifId-do-contribuinte';

interface AgtResult {
  name: string | null;
  status?: string;
  tipo?: string;
}

/**
 * Consulta o nome do contribuinte directamente no portal da AGT.
 * O portal é JSF/PrimeFaces: requer GET inicial para obter a sessão
 * (JSESSIONID) e o ViewState, seguido de POST AJAX.
 */
async function lookupAgt(nif: string): Promise<AgtResult | null> {
  try {
    // 1) GET inicial para obter cookies de sessão e ViewState
    const dispatcher = await getAgtDispatcher();
    const getRes = await fetch(AGT_PORTAL, {
      method: 'GET',
      ...(dispatcher ? { dispatcher } : {}),
      headers: {
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    if (!getRes.ok) return null;

    // Capturar cookies (JSESSIONID)
    const setCookie = getRes.headers.get('set-cookie') || '';
    const cookies = setCookie
      .split(/,(?=\s*\w+=)/)
      .map((c) => c.split(';')[0].trim())
      .filter(Boolean)
      .join('; ');

    const html = await getRes.text();

    // Extrair ViewState
    const vsMatch = html.match(/name="javax\.faces\.ViewState"[^>]*value="([^"]+)"/);
    if (!vsMatch) return null;
    const viewState = vsMatch[1];

    // IDs dos campos (podem mudar entre versões do portal; tentar os conhecidos)
    // Tentar extrair do HTML para maior robustez
    const sourceIdMatch = html.match(/id="(j_id_[a-z0-9]+:j_id_[a-z0-9]+)"[^>]*value="[^"]*consultar/i);
    const sourceId = sourceIdMatch ? sourceIdMatch[1] : 'j_id_2x:j_id_34';

    const txtIdMatch = html.match(/id="(j_id_[a-z0-9]+:txtNIFNumber)"/);
    const txtId = txtIdMatch ? txtIdMatch[1] : 'j_id_2x:txtNIFNumber';

    const submitId = sourceId; // o botão de submit tem o mesmo id do source

    // 2) POST AJAX com o NIF
    const params = new URLSearchParams();
    params.append('javax.faces.partial.ajax', 'true');
    params.append('javax.faces.source', sourceId);
    params.append('javax.faces.partial.execute', sourceId.split(':')[0]);
    params.append('javax.faces.partial.render', 'showpanelNIF');
    params.append(sourceId, sourceId);
    params.append(txtId, nif);
    params.append(sourceId.split(':')[0] + '_SUBMIT', '1');
    params.append('javax.faces.ViewState', viewState);

    const postRes = await fetch(AGT_PORTAL, {
      method: 'POST',
      ...(dispatcher ? { dispatcher } : {}),
      headers: {
        Accept: 'application/xml, text/xml, */*; q=0.01',
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        'Cache-Control': 'no-cache',
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'Faces-Request': 'partial/ajax',
        Origin: 'https://portaldocontribuinte.minfin.gov.ao',
        Pragma: 'no-cache',
        Referer: AGT_PORTAL,
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'X-Requested-With': 'XMLHttpRequest',
        Cookie: cookies,
      },
      body: params.toString(),
    });

    if (!postRes.ok) return null;
    const text = await postRes.text();

    // Extrair o CDATA do update showpanelNIF
    const updateMatch = text.match(/<update id="showpanelNIF"><!\[CDATA\[([\s\S]*?)\]\]><\/update>/);
    if (!updateMatch) return null;
    const panelHtml = updateMatch[1];

    // Extrair os valores das labels control-label
    const labelRegex = /<label[^>]*class="[^"]*control-label[^"]*"[^>]*>([\s\S]*?)<\/label>/g;
    const valores: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = labelRegex.exec(panelHtml)) !== null) {
      const v = m[1].replace(/<[^>]+>/g, '').trim();
      if (v) valores.push(v);
    }

    // Os valores vêm em pares: ['NIF:', '<nif>', 'Nome:', '<nome>', 'Tipo:', ...]
    const nomeIdx = valores.findIndex((v) => /^nome:?$/i.test(v));
    if (nomeIdx === -1 || nomeIdx + 1 >= valores.length) return null;
    const name = valores[nomeIdx + 1];

    const tipoIdx = valores.findIndex((v) => /^tipo:?$/i.test(v));
    const statusIdx = valores.findIndex((v) => /^estado:?$/i.test(v));
    const tipo = tipoIdx !== -1 ? valores[tipoIdx + 1] : undefined;
    const status = statusIdx !== -1 ? valores[statusIdx + 1] : undefined;

    if (!name) return null;
    if (/não encontrado|invalido|inválido|nif não/i.test(name)) return null;

    return { name, status, tipo };
  } catch (error) {
    console.error('[AGT portal lookup]', error);
    return null;
  }
}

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

  // 1) Tentativa via portal da AGT (fonte autoritativa, sem chave)
  const agt = await lookupAgt(nif);
  if (agt?.name) {
    return NextResponse.json({
      found: true,
      name: agt.name,
      status: agt.status,
      tipo: agt.tipo,
      source: 'agt-portal',
    });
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
