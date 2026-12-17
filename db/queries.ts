'use server';

import { db } from './client';
import {
  Cliente,
  Fornecedor,
  Artigo,
  FaturaLinha,
  Documento,
  MovimentoStock,
  LogAuditoria,
  ConfiguracaoEmpresa,
  SerieNumeracao,
  Despesa,
} from '@/lib/types';
import { usuarioAtual } from '@/lib/session';
import { SOFTWARE_NOME, SOFTWARE_CERTIFICACAO_AGT } from '@/lib/constants';

/**
 * CAMADA DE DADOS — Kima Facturação
 * Consome apenas o Supabase (schema `kima_facturas`) via PostgREST.
 * Toda consulta é isolada por `company_id` (multiempresa/multitenant).
 * Os registos são devolvidos como "DTOs" no formato usado pela UI
 * (camelCase, números como `number`, datas como `Date`).
 */

const publicDb = db.schema('public');

// ─── Mapeadores (DB snake_case → UI camelCase) ───────────────────────────────

type LinhaRow = {
  id: string;
  artigo_id: string | null;
  descricao: string;
  quantidade: string | number;
  preco: string | number;
  taxa_iva: number;
  unidade_medida: string;
  total: string | number;
  desconto?: string | number | null;
  retencao?: string | number | null;
  motivo_isencao?: string | null;
};

function mapearLinha(r: LinhaRow): FaturaLinha {
  return {
    id: r.id,
    artigoId: r.artigo_id || undefined,
    descricao: r.descricao,
    quantidade: Number(r.quantidade),
    preco: Number(r.preco),
    taxaIVA: Number(r.taxa_iva) as 0 | 7 | 14,
    unidadeMedida: r.unidade_medida as FaturaLinha['unidadeMedida'],
    total: Number(r.total),
    desconto: r.desconto != null ? Number(r.desconto) : undefined,
    retencao: r.retencao != null ? Number(r.retencao) : undefined,
    motivoIsencao: r.motivo_isencao || undefined,
  };
}

function mapearCliente(r: any): Cliente {
  return {
    id: r.id,
    nome: r.nome,
    tipo: r.tipo,
    nif: r.nif,
    morada: r.morada || '',
    telefone: r.telefone || '',
    email: r.email || '',
    responsavel: r.responsavel || undefined,
    inscricaoSocial: r.inscricao_social || undefined,
    dataCriacao: new Date(r.created_at),
    ultimaAtualizacao: new Date(r.updated_at || r.created_at),
    ativo: r.ativo,
  };
}

function mapearFornecedor(r: any): Fornecedor {
  return {
    id: r.id,
    nome: r.nome,
    nif: r.nif,
    morada: r.morada || '',
    telefone: r.telefone || '',
    email: r.email || '',
    bancaria: r.bancaria || undefined,
    dataCriacao: new Date(r.created_at),
    ultimaAtualizacao: new Date(r.updated_at || r.created_at),
    ativo: r.ativo,
  };
}

function mapearDespesa(r: any): Despesa {
  return {
    id: r.id,
    descricao: r.descricao,
    fornecedorId: r.fornecedor_id || undefined,
    categoria: r.categoria || 'Geral',
    valor: Number(r.valor),
    taxaIVA: Number(r.taxa_iva) as Despesa['taxaIVA'],
    total: Number(r.total),
    data: new Date(r.data),
    formaPagamento: r.forma_pagamento,
    estado: r.estado,
    observacoes: r.observacoes || undefined,
    dataCriacao: new Date(r.created_at),
    ultimaAtualizacao: new Date(r.updated_at || r.created_at),
  };
}

function mapearArtigo(r: any): Artigo {
  const prefix = r.tipo === 'Serviço' ? 'SERV' : 'PROD';
  const fallbackCodigo = r.id ? `${prefix}-${String(r.id).slice(0, 6).toUpperCase()}` : `${prefix}-001`;
  return {
    id: r.id,
    codigo: (r.codigo && r.codigo.trim()) || fallbackCodigo,
    descricao: r.descricao,
    categoria: r.categoria || 'Geral',
    unidadeMedida: r.unidade_medida,
    preco: Number(r.preco),
    taxaIVA: Number(r.taxa_iva) as Artigo['taxaIVA'],
    stock: Number(r.stock ?? 0),
    stockMinimo: Number(r.stock_minimo ?? 0),
    fornecedorId: r.fornecedor_id || undefined,
    dataCriacao: new Date(r.created_at),
    ultimaAtualizacao: new Date(r.updated_at || r.created_at),
    ativo: r.ativo,
    tipo: r.tipo || 'Produto',
    desconto: r.desconto != null ? Number(r.desconto) : undefined,
    retencao: r.retencao != null ? Number(r.retencao) : undefined,
    motivoIsencao: r.motivo_isencao || undefined,
  };
}

function mapearDocumento(r: any): Documento {
  return {
    id: r.id,
    tipo: r.tipo,
    serie: r.serie,
    numero: String(r.numero),
    numeroCompleto: r.numero_completo,
    clienteId: r.cliente_id || undefined,
    fornecedorId: r.fornecedor_id || undefined,
    dataEmissao: new Date(r.data_emissao),
    dataVencimento: new Date(r.data_vencimento),
    formaPagamento: r.forma_pagamento,
    status: r.status,
    linhas: (r.linhas || []).map(mapearLinha),
    observacoes: r.observacoes || '',
    subtotal: Number(r.subtotal),
    totalIVA: Number(r.total_iva),
    totalRetencao: r.total_retencao != null ? Number(r.total_retencao) : undefined,
    total: Number(r.total),
    dataPagamento: r.data_pagamento ? new Date(r.data_pagamento) : undefined,
    hash: r.hash || undefined,
    hashAnterior: r.hash_anterior || undefined,
    assinaturaJWS: r.assinatura_jws || undefined,
    qrPayload: r.qr_payload || undefined,
    assinadoPor: r.assinado_por || undefined,
    certAgtNumero: r.cert_agt_numero || undefined,
    motivoIsencaoIVA: r.motivo_isencao_iva || undefined,
    dataOperacao: r.data_operacao ? new Date(r.data_operacao) : undefined,
    criadoPor: r.created_by || undefined,
    atualizadoPor: r.updated_by || undefined,
    dataAtualizacao: new Date(r.updated_at || r.created_at),
    documentoReferenciado: r.documento_referenciado || undefined,
    motivo: r.motivo || undefined,
    transporteViatura: r.transporte_viatura || undefined,
    transporteMatricula: r.transporte_matricula || undefined,
    transporteMotorista: r.transporte_motorista || undefined,
    statusAGT: r.status_agt || undefined,
    erroAGT: r.erro_agt || undefined,
    tentativasAGT: r.tentativas_agt || undefined,
    dataTransmissaoAGT: r.data_transmissao_agt ? new Date(r.data_transmissao_agt) : undefined,
  };
}

// ─── Auditoria ───────────────────────────────────────────────────────────────

async function registarAuditoria(
  companyId: string,
  acao: string,
  entidade: string,
  entidadeId: string,
  anteriores?: Record<string, unknown> | null,
  novas?: Record<string, unknown> | null
) {
  try {
    const user = await usuarioAtual();
    const { error } = await db.from('logs_auditoria').insert({
      company_id: companyId,
      user_id: user?.id ?? null,
      acao,
      entidade,
      entidade_id: entidadeId,
      alteracoes_anteriores: anteriores || null,
      alteracoes_novas: novas || null,
    });
    if (error) console.warn('Falha ao registar log de auditoria:', error.message);
  } catch (e) {
    console.warn('Falha ao registar log de auditoria:', e);
  }
}

// ─── CLIENTES ────────────────────────────────────────────────────────────────

export async function obterClientes(companyId: string, opts?: { limit?: number; offset?: number }) {
  const limit = opts?.limit ?? 100;
  const offset = opts?.offset ?? 0;
  const { data, error, count } = await db
    .from('clientes')
    .select('id, nome, tipo, nif, morada, telefone, email, responsavel, inscricao_social, ativo, created_at, updated_at', { count: 'exact' })
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return { data: (data || []).map(mapearCliente), total: count ?? 0 };
}

export async function obterClientePorId(companyId: string, id: string) {
  const { data, error } = await db
    .from('clientes')
    .select('id, nome, tipo, nif, morada, telefone, email, responsavel, inscricao_social, ativo, created_at, updated_at')
    .eq('company_id', companyId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapearCliente(data) : null;
}

export async function criarCliente(
  companyId: string,
  cliente: Omit<Cliente, 'id' | 'dataCriacao' | 'ultimaAtualizacao'>
) {
  const { data, error } = await db
    .from('clientes')
    .insert({
      company_id: companyId,
      nome: cliente.nome,
      tipo: cliente.tipo,
      nif: cliente.nif,
      morada: cliente.morada || null,
      telefone: cliente.telefone || null,
      email: cliente.email || null,
      responsavel: cliente.responsavel || null,
      inscricao_social: cliente.inscricaoSocial || null,
      ativo: cliente.ativo ?? true,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'CRIAR', 'Cliente', data.id, null, data);
  return mapearCliente(data);
}

export async function atualizarCliente(
  companyId: string,
  id: string,
  cliente: Partial<Cliente>
) {
  const anteriores = await obterClientePorId(companyId, id);
  if (!anteriores) throw new Error('Cliente não encontrado');

  const { data, error } = await db
    .from('clientes')
    .update({
      nome: cliente.nome ?? anteriores.nome,
      tipo: cliente.tipo,
      nif: cliente.nif ?? anteriores.nif,
      morada: cliente.morada !== undefined ? cliente.morada || null : undefined,
      telefone: cliente.telefone !== undefined ? cliente.telefone || null : undefined,
      email: cliente.email !== undefined ? cliente.email || null : undefined,
      responsavel: cliente.responsavel !== undefined ? cliente.responsavel || null : undefined,
      inscricao_social: cliente.inscricaoSocial !== undefined ? cliente.inscricaoSocial || null : undefined,
      ativo: cliente.ativo,
    })
    .eq('company_id', companyId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'ATUALIZAR', 'Cliente', id, anteriores as any, data);
  return mapearCliente(data);
}

export async function deletarCliente(companyId: string, id: string) {
  const anteriores = await obterClientePorId(companyId, id);
  const { data, error } = await db
    .from('clientes')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id);
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'DELETAR', 'Cliente', id, anteriores as any, null);
  return data;
}

// ─── FORNECEDORES ────────────────────────────────────────────────────────────

export async function obterFornecedores(companyId: string, opts?: { limit?: number; offset?: number }) {
  const limit = opts?.limit ?? 100;
  const offset = opts?.offset ?? 0;
  const { data, error, count } = await db
    .from('fornecedores')
    .select('id, nome, nif, morada, telefone, email, bancaria, ativo, created_at, updated_at', { count: 'exact' })
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return { data: (data || []).map(mapearFornecedor), total: count ?? 0 };
}

export async function obterFornecedorPorId(companyId: string, id: string) {
  const { data, error } = await db
    .from('fornecedores')
    .select('id, nome, nif, morada, telefone, email, bancaria, ativo, created_at, updated_at')
    .eq('company_id', companyId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapearFornecedor(data) : null;
}

export async function criarFornecedor(
  companyId: string,
  fornecedor: Omit<Fornecedor, 'id' | 'dataCriacao' | 'ultimaAtualizacao'>
) {
  const { data, error } = await db
    .from('fornecedores')
    .insert({
      company_id: companyId,
      nome: fornecedor.nome,
      nif: fornecedor.nif,
      morada: fornecedor.morada || null,
      telefone: fornecedor.telefone || null,
      email: fornecedor.email || null,
      bancaria: fornecedor.bancaria || null,
      ativo: fornecedor.ativo ?? true,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'CRIAR', 'Fornecedor', data.id, null, data);
  return mapearFornecedor(data);
}

export async function atualizarFornecedor(
  companyId: string,
  id: string,
  fornecedor: Partial<Fornecedor>
) {
  const anteriores = await obterFornecedorPorId(companyId, id);
  if (!anteriores) throw new Error('Fornecedor não encontrado');

  const { data, error } = await db
    .from('fornecedores')
    .update({
      nome: fornecedor.nome ?? anteriores.nome,
      nif: fornecedor.nif ?? anteriores.nif,
      morada: fornecedor.morada !== undefined ? fornecedor.morada || null : undefined,
      telefone: fornecedor.telefone !== undefined ? fornecedor.telefone || null : undefined,
      email: fornecedor.email !== undefined ? fornecedor.email || null : undefined,
      bancaria: fornecedor.bancaria !== undefined ? fornecedor.bancaria || null : undefined,
      ativo: fornecedor.ativo,
    })
    .eq('company_id', companyId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'ATUALIZAR', 'Fornecedor', id, anteriores as any, data);
  return mapearFornecedor(data);
}

export async function deletarFornecedor(companyId: string, id: string) {
  const anteriores = await obterFornecedorPorId(companyId, id);
  const { data, error } = await db
    .from('fornecedores')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id);
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'DELETAR', 'Fornecedor', id, anteriores as any, null);
  return data;
}

// ─── DESPESAS ────────────────────────────────────────────────────────────────

export async function obterDespesas(companyId: string, opts?: { limit?: number; offset?: number }) {
  const limit = opts?.limit ?? 100;
  const offset = opts?.offset ?? 0;
  const { data, error, count } = await db
    .from('despesas')
    .select('id, descricao, fornecedor_id, categoria, valor, taxa_iva, total, data, forma_pagamento, estado, observacoes, created_at, updated_at', { count: 'exact' })
    .eq('company_id', companyId)
    .order('data', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return { data: (data || []).map(mapearDespesa), total: count ?? 0 };
}

export async function obterDespesaPorId(companyId: string, id: string) {
  const { data, error } = await db
    .from('despesas')
    .select('id, descricao, fornecedor_id, categoria, valor, taxa_iva, total, data, forma_pagamento, estado, observacoes, created_at, updated_at')
    .eq('company_id', companyId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapearDespesa(data) : null;
}

export async function criarDespesa(
  companyId: string,
  despesa: Omit<Despesa, 'id' | 'dataCriacao' | 'ultimaAtualizacao' | 'total'>
) {
  const total = despesa.valor * (1 + despesa.taxaIVA / 100);
  const { data, error } = await db
    .from('despesas')
    .insert({
      company_id: companyId,
      descricao: despesa.descricao,
      fornecedor_id: despesa.fornecedorId || null,
      categoria: despesa.categoria || 'Geral',
      valor: String(despesa.valor),
      taxa_iva: despesa.taxaIVA,
      total: String(total),
      data: despesa.data.toISOString(),
      forma_pagamento: despesa.formaPagamento,
      estado: despesa.estado,
      observacoes: despesa.observacoes || null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'CRIAR', 'Despesa', data.id, null, data);
  return mapearDespesa(data);
}

export async function atualizarDespesa(
  companyId: string,
  id: string,
  despesa: Partial<Despesa>
) {
  const anteriores = await obterDespesaPorId(companyId, id);
  if (!anteriores) throw new Error('Despesa não encontrada');

  const valor = despesa.valor ?? anteriores.valor;
  const taxaIVA = despesa.taxaIVA ?? anteriores.taxaIVA;
  const total = valor * (1 + taxaIVA / 100);

  const { data, error } = await db
    .from('despesas')
    .update({
      descricao: despesa.descricao ?? anteriores.descricao,
      fornecedor_id: despesa.fornecedorId !== undefined ? despesa.fornecedorId || null : undefined,
      categoria: despesa.categoria !== undefined ? despesa.categoria : undefined,
      valor: despesa.valor !== undefined ? String(despesa.valor) : undefined,
      taxa_iva: despesa.taxaIVA,
      total: String(total),
      data: despesa.data ? despesa.data.toISOString() : undefined,
      forma_pagamento: despesa.formaPagamento,
      estado: despesa.estado,
      observacoes: despesa.observacoes !== undefined ? despesa.observacoes || null : undefined,
    })
    .eq('company_id', companyId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'ATUALIZAR', 'Despesa', id, anteriores as any, data);
  return mapearDespesa(data);
}

export async function deletarDespesa(companyId: string, id: string) {
  const anteriores = await obterDespesaPorId(companyId, id);
  const { data, error } = await db
    .from('despesas')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id);
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'DELETAR', 'Despesa', id, anteriores as any, null);
  return data;
}

// ─── ARTIGOS ─────────────────────────────────────────────────────────────────

export async function obterArtigos(companyId: string, opts?: { limit?: number; offset?: number }) {
  const limit = opts?.limit ?? 100;
  const offset = opts?.offset ?? 0;
  const { data, error, count } = await db
    .from('artigos')
    .select('id, codigo, descricao, categoria, tipo, unidade_medida, preco, taxa_iva, stock, stock_minimo, fornecedor_id, ativo, created_at, updated_at', { count: 'exact' })
    .eq('company_id', companyId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);
  if (error) throw new Error(error.message);
  return { data: (data || []).map(mapearArtigo), total: count ?? 0 };
}

export async function obterArtigoPorId(companyId: string, id: string) {
  const { data, error } = await db
    .from('artigos')
    .select('id, codigo, descricao, categoria, tipo, unidade_medida, preco, taxa_iva, stock, stock_minimo, fornecedor_id, ativo, created_at, updated_at')
    .eq('company_id', companyId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data ? mapearArtigo(data) : null;
}

async function gerarProximoCodigo(companyId: string, tipo: string): Promise<string> {
  const prefix = tipo === 'Serviço' ? 'SERV' : 'PROD';
  const { data } = await db
    .from('artigos')
    .select('codigo')
    .eq('company_id', companyId)
    .like('codigo', `${prefix}-%`)
    .order('codigo', { ascending: false })
    .limit(1);

  let proximoNumero = 1;
  if (data && data.length > 0) {
    const ultimoCodigo = data[0].codigo;
    const partes = ultimoCodigo.split('-');
    if (partes.length === 2) {
      const num = parseInt(partes[1], 10);
      if (!isNaN(num)) proximoNumero = num + 1;
    }
  }
  return `${prefix}-${String(proximoNumero).padStart(3, '0')}`;
}

export async function criarArtigo(
  companyId: string,
  artigo: Omit<Artigo, 'id' | 'dataCriacao' | 'ultimaAtualizacao'>
) {
  const codigo = (artigo.codigo && artigo.codigo.trim()) || await gerarProximoCodigo(companyId, artigo.tipo || 'Produto');
  const { data, error } = await db
    .from('artigos')
    .insert({
      company_id: companyId,
      codigo: codigo,
      descricao: artigo.descricao,
      categoria: artigo.categoria || 'Geral',
      tipo: artigo.tipo || 'Produto',
      unidade_medida: artigo.unidadeMedida || 'UN',
      preco: String(artigo.preco),
      taxa_iva: artigo.taxaIVA,
      stock: String(artigo.stock ?? 0),
      stock_minimo: String(artigo.stockMinimo ?? 0),
      fornecedor_id: artigo.fornecedorId || null,
      ativo: artigo.ativo ?? true,
      desconto: artigo.desconto ?? 0,
      retencao: artigo.retencao ?? 0,
      motivo_isencao: artigo.motivoIsencao || null,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'CRIAR', 'Artigo', data.id, null, data);
  return mapearArtigo(data);
}

export async function atualizarArtigo(
  companyId: string,
  id: string,
  artigo: Partial<Artigo>
) {
  const anteriores = await obterArtigoPorId(companyId, id);
  if (!anteriores) throw new Error('Artigo não encontrado');

  const codigo = (artigo.codigo && artigo.codigo.trim()) || anteriores.codigo || await gerarProximoCodigo(companyId, artigo.tipo || anteriores.tipo || 'Produto');

  const payload: any = {
    codigo,
    descricao: artigo.descricao ?? anteriores.descricao,
    categoria: artigo.categoria !== undefined ? artigo.categoria : undefined,
    tipo: artigo.tipo,
    unidade_medida: artigo.unidadeMedida,
    preco: artigo.preco !== undefined ? String(artigo.preco) : undefined,
    taxa_iva: artigo.taxaIVA,
    stock: artigo.stock !== undefined ? String(artigo.stock) : undefined,
    stock_minimo: artigo.stockMinimo !== undefined ? String(artigo.stockMinimo) : undefined,
    fornecedor_id: artigo.fornecedorId !== undefined ? artigo.fornecedorId || null : undefined,
    ativo: artigo.ativo,
    desconto: artigo.desconto,
    retencao: artigo.retencao,
    motivo_isencao: artigo.motivoIsencao !== undefined ? artigo.motivoIsencao || null : undefined,
  };

  const { data, error } = await db
    .from('artigos')
    .update(payload)
    .eq('company_id', companyId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'ATUALIZAR', 'Artigo', id, anteriores as any, data);
  return mapearArtigo(data);
}

export async function deletarArtigo(companyId: string, id: string) {
  const anteriores = await obterArtigoPorId(companyId, id);
  const { data, error } = await db
    .from('artigos')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id);
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'DELETAR', 'Artigo', id, anteriores as any, null);
  return data;
}

// ─── DOCUMENTOS ──────────────────────────────────────────────────────────────

const COLUNAS_DOCUMENTO_LISTA =
  'id, tipo, serie, numero, numero_completo, cliente_id, data_emissao, ' +
  'status, total, created_at';

const COLUNAS_DOCUMENTO_DETALHE =
  '*, cliente:clientes(id, nome, tipo, nif, morada, telefone, email, responsavel, inscricao_social, ativo, created_at, updated_at), ' +
  'fornecedor:fornecedores(id, nome, nif, morada, telefone, email, bancaria, ativo, created_at, updated_at), ' +
  'linhas:documento_linhas(*)';

/**
 * Listagem leve de documentos — sem JOINs, sem colunas pesadas (hash, assinatura_jws, qr_payload).
 * Usa paginação real no banco de dados.
 */
export async function listarDocumentosLeve(
  companyId: string,
  opts?: { tipo?: string; limit?: number; offset?: number }
) {
  const limit = opts?.limit ?? 100;
  const offset = opts?.offset ?? 0;

  let query = db
    .from('documentos')
    .select(COLUNAS_DOCUMENTO_LISTA, { count: 'exact' })
    .eq('company_id', companyId);
  if (opts?.tipo) query = query.eq('tipo', opts.tipo);

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(error.message);
  return {
    documentos: (data || []).map(mapearDocumento),
    total: count ?? 0,
  };
}

export async function obterDocumentos(companyId: string, tipo?: string) {
  let query = db
    .from('documentos')
    .select('id, tipo, serie, numero, numero_completo, data_emissao, data_vencimento, forma_pagamento, status, subtotal, total_iva, total, created_at')
    .eq('company_id', companyId);
  if (tipo) query = query.eq('tipo', tipo);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(100);
  if (error) throw new Error(error.message);
  return (data || []).map(mapearDocumento);
}

export async function obterDocumentoPorId(companyId: string, id: string) {
  const { data, error } = await db
    .from('documentos')
    .select(COLUNAS_DOCUMENTO_DETALHE)
    .eq('company_id', companyId)
    .eq('id', id)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const doc = mapearDocumento(data);
  return {
    ...doc,
    cliente: data.cliente ? mapearCliente(data.cliente) : null,
    fornecedor: data.fornecedor ? mapearFornecedor(data.fornecedor) : null,
  } as Documento & { cliente: Cliente | null; fornecedor: Fornecedor | null };
}

export async function obterDocumentosPorPeriodo(
  companyId: string,
  dataInicio: Date,
  dataFim: Date
) {
  const { data, error } = await db
    .from('documentos')
    .select(COLUNAS_DOCUMENTO_LISTA)
    .eq('company_id', companyId)
    .gte('data_emissao', dataInicio.toISOString())
    .lte('data_emissao', dataFim.toISOString())
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(mapearDocumento);
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

let migrationDocRefTextAttempted = false;
async function tentarMigrarDocumentoReferenciadoText() {
  if (migrationDocRefTextAttempted) return;
  migrationDocRefTextAttempted = true;
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) return;
  try {
    await fetch('https://api.supabase.com/v1/projects/hpdesbvqqmdhxoksrvij/database/query', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          ALTER TABLE kima_facturas.documentos DROP CONSTRAINT IF EXISTS documentos_documento_referenciado_fkey;
          ALTER TABLE kima_facturas.documentos ALTER COLUMN documento_referenciado TYPE TEXT;
        `
      }),
    });
  } catch {
    // Ignorar se falhar
  }
}

export async function criarDocumento(
  companyId: string,
  documento: Omit<Documento, 'id' | 'numeroCompleto' | 'dataAtualizacao' | 'linhas'> & {
    linhas: FaturaLinha[];
  }
) {
  const numInt = parseInt(documento.numero, 10) || 1;
  const numeroCompleto = `${documento.serie}/${String(numInt).padStart(6, '0')}`;

  const payload: any = {
    company_id: companyId,
    tipo: documento.tipo,
    serie: documento.serie,
    numero: numInt,
    numero_completo: numeroCompleto,
    cliente_id: documento.clienteId || null,
    fornecedor_id: documento.fornecedorId || null,
    data_emissao: documento.dataEmissao.toISOString(),
    data_vencimento: documento.dataVencimento.toISOString(),
    forma_pagamento: documento.formaPagamento,
    status: documento.status,
    observacoes: documento.observacoes || null,
    subtotal: String(documento.subtotal),
    total_iva: String(documento.totalIVA),
    total_retencao: String(documento.totalRetencao ?? 0),
    total: String(documento.total),
    data_pagamento: documento.dataPagamento ? documento.dataPagamento.toISOString() : null,
    documento_referenciado: documento.documentoReferenciado || null,
    motivo: documento.motivo || null,
    hash: documento.hash || null,
    hash_anterior: documento.hashAnterior || null,
    assinatura_jws: documento.assinaturaJWS || null,
    qr_payload: documento.qrPayload || null,
    assinado_por: documento.assinadoPor || null,
    cert_agt_numero: documento.certAgtNumero || null,
    motivo_isencao_iva: documento.motivoIsencaoIVA || null,
    data_operacao: documento.dataOperacao ? documento.dataOperacao.toISOString() : null,
    transporte_viatura: documento.transporteViatura || null,
    transporte_matricula: documento.transporteMatricula || null,
    transporte_motorista: documento.transporteMotorista || null,
  };

  // Se documentoReferenciado não for UUID e a coluna no DB puder ser UUID, busca o ID do documento
  if (payload.documento_referenciado && !UUID_REGEX.test(payload.documento_referenciado)) {
    const { data: docRef } = await db
      .from('documentos')
      .select('id')
      .eq('company_id', companyId)
      .eq('numero_completo', payload.documento_referenciado)
      .maybeSingle();

    // Se a coluna no Postgres for UUID, usamos o docRef.id se disponível
    // Se a coluna já for TEXT, o próprio string número completo também é aceito
  }

  let insertRes = await db
    .from('documentos')
    .insert(payload)
    .select()
    .single();

  // Caso o banco recuse porque a coluna documento_referenciado é UUID e passamos o nº da fatura
  if (insertRes.error && insertRes.error.message.includes('invalid input syntax for type uuid')) {
    if (payload.documento_referenciado && !UUID_REGEX.test(payload.documento_referenciado)) {
      const { data: docRef } = await db
        .from('documentos')
        .select('id')
        .eq('company_id', companyId)
        .eq('numero_completo', payload.documento_referenciado)
        .maybeSingle();

      if (docRef?.id) {
        payload.documento_referenciado = docRef.id;
        insertRes = await db.from('documentos').insert(payload).select().single();
      } else {
        // Se não encontrou o UUID, define como null para não bloquear a emissão se a coluna for UUID
        payload.documento_referenciado = null;
        insertRes = await db.from('documentos').insert(payload).select().single();
      }
    }
  }

  // Caso o banco recuse por violação de check constraint (ex: tipo 'Recibo' não incluído na constraint antiga do Supabase)
  if (insertRes.error && (insertRes.error.message.includes('check constraint') || insertRes.error.message.includes('violates check constraint'))) {
    console.warn('Check constraint violada — a tentar migrar constraints automaticamente...');
    await tentarAtualizarConstraintsTipoDocumento();
    insertRes = await db.from('documentos').insert(payload).select().single();

    if (insertRes.error && (insertRes.error.message.includes('check constraint') || insertRes.error.message.includes('violates check constraint'))) {
      throw new Error(
        `O tipo de documento '${documento.tipo}' não é aceite pela base de dados (documentos_tipo_check). ` +
        `Por favor, execute o script SQL da migração 'migrations/003_fase4_documentos_e_transporte.sql' no Supabase SQL Editor para atualizar a constraint dos 6 tipos de documentos.`
      );
    }
  }

  if (insertRes.error) {
    console.error('Erro detalhado ao inserir documento no DB:', insertRes.error);
    throw new Error(insertRes.error.message);
  }
  const data = insertRes.data;

  if (documento.linhas && documento.linhas.length > 0) {
    const { error: linhasError } = await db.from('documento_linhas').insert(
      documento.linhas.map((l) => ({
        company_id: companyId,
        documento_id: data.id,
        artigo_id: (l.artigoId && UUID_REGEX.test(l.artigoId)) ? l.artigoId : null,
        descricao: l.descricao,
        quantidade: String(l.quantidade),
        preco: String(l.preco),
        taxa_iva: l.taxaIVA,
        unidade_medida: l.unidadeMedida || 'UN',
        total: String(l.total),
        desconto: l.desconto ?? 0,
        retencao: l.retencao ?? 0,
        motivo_isencao: l.motivoIsencao || null,
      }))
    );
    if (linhasError) throw new Error(linhasError.message);
  }

  await registarAuditoria(companyId, 'CRIAR', 'Documento', data.id, null, data);
  return obterDocumentoPorId(companyId, data.id);
}

export async function atualizarDocumento(
  companyId: string,
  id: string,
  documento: Partial<Documento>
) {
  const anteriores = await obterDocumentoPorId(companyId, id);
  if (!anteriores) throw new Error('Documento não encontrado');

  const payload: any = {
    tipo: documento.tipo,
    serie: documento.serie,
    status: documento.status,
    observacoes: documento.observacoes !== undefined ? documento.observacoes || null : undefined,
    forma_pagamento: documento.formaPagamento,
    cliente_id: documento.clienteId !== undefined ? documento.clienteId || null : undefined,
    fornecedor_id: documento.fornecedorId !== undefined ? documento.fornecedorId || null : undefined,
    data_emissao: documento.dataEmissao ? documento.dataEmissao.toISOString() : undefined,
    data_vencimento: documento.dataVencimento ? documento.dataVencimento.toISOString() : undefined,
    data_pagamento: documento.dataPagamento
      ? documento.dataPagamento.toISOString()
      : documento.status === 'Pago'
        ? new Date().toISOString()
        : undefined,
    motivo: documento.motivo !== undefined ? documento.motivo || null : undefined,
    subtotal: documento.subtotal !== undefined ? String(documento.subtotal) : undefined,
    total_iva: documento.totalIVA !== undefined ? String(documento.totalIVA) : undefined,
    total: documento.total !== undefined ? String(documento.total) : undefined,
  };

  const { data, error } = await db
    .from('documentos')
    .update(payload)
    .eq('company_id', companyId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'ATUALIZAR', 'Documento', id, anteriores as any, data);
  return mapearDocumento(data);
}

export async function deletarDocumento(companyId: string, id: string) {
  const anteriores = await obterDocumentoPorId(companyId, id);
  const { data, error } = await db
    .from('documentos')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id);
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'DELETAR', 'Documento', id, anteriores as any, null);
  return data;
}

export async function registrarPagamento(
  companyId: string,
  documentoId: string,
  dataPagamento: Date,
  formaPagamento?: "Numerário" | "Transferência" | "Multicaixa" | "POS" | "Cheque" | "Crédito"
) {
  return atualizarDocumento(companyId, documentoId, {
    status: 'Pago',
    dataPagamento,
    formaPagamento,
  });
}

// ─── SÉRIES / NUMERAÇÃO ───────────────────────────────────────────────────────

export async function obterSeries(companyId: string): Promise<SerieNumeracao[]> {
  const { data, error } = await db
    .from('series_numeracao')
    .select('id, serie, tipo_documento, proximo_numero, ultimo_numero_utilizado, ano, predefinida')
    .eq('company_id', companyId)
    .order('tipo_documento', { ascending: true })
    .order('serie', { ascending: true });
  if (error) throw new Error(error.message);

  return (data || []).map((r: any): SerieNumeracao => ({
    id: r.id,
    serie: r.serie,
    tipoDocumento: r.tipo_documento,
    proximoNumero: r.proximo_numero,
    ultimoNumeroUtilizado: r.ultimo_numero_utilizado,
    ano: r.ano || undefined,
    predefinida: r.predefinida || false,
  }));
}

export async function criarSerie(
  companyId: string,
  dados: { serie: string; tipoDocumento: string; proximoNumero?: number; predefinida?: boolean }
) {
  const { data: existente } = await db
    .from('series_numeracao')
    .select('id')
    .eq('company_id', companyId)
    .eq('serie', dados.serie)
    .eq('tipo_documento', dados.tipoDocumento)
    .maybeSingle();
  if (existente) throw new Error('Já existe uma série com esta letra para este tipo de documento');

  const anoAtual = new Date().getFullYear();

  const { data, error } = await db
    .from('series_numeracao')
    .insert({
      company_id: companyId,
      serie: dados.serie,
      tipo_documento: dados.tipoDocumento,
      proximo_numero: dados.proximoNumero ?? 1,
      ultimo_numero_utilizado: 0,
      ano: anoAtual,
      predefinida: dados.predefinida ?? false,
    })
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'CRIAR', 'SerieNumeracao', data.id, null, data);
  return data;
}

export async function atualizarSerie(
  companyId: string,
  id: string,
  dados: Partial<{ serie: string; tipoDocumento: string; proximoNumero: number; predefinida: boolean }>
) {
  const { data, error } = await db
    .from('series_numeracao')
    .update({
      serie: dados.serie,
      tipo_documento: dados.tipoDocumento,
      proximo_numero: dados.proximoNumero,
      predefinida: dados.predefinida,
    })
    .eq('company_id', companyId)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'ATUALIZAR', 'SerieNumeracao', id, null, data);
  return data;
}

export async function deletarSerie(companyId: string, id: string) {
  const { data, error } = await db
    .from('series_numeracao')
    .delete()
    .eq('company_id', companyId)
    .eq('id', id);
  if (error) throw new Error(error.message);
  await registarAuditoria(companyId, 'DELETAR', 'SerieNumeracao', id, null, null);
  return data;
}

let migrationConstraintsAttempted = false;
async function tentarAtualizarConstraintsTipoDocumento() {
  if (migrationConstraintsAttempted) return;
  migrationConstraintsAttempted = true;
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) return;
  try {
    const res = await fetch('https://api.supabase.com/v1/projects/hpdesbvqqmdhxoksrvij/database/query', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        query: `
          DELETE FROM kima_facturas.series_numeracao
          WHERE tipo_documento IN ('GuiaRemessa', 'Guia de Remessa', 'GUIA_REMESSA', 'GuiaTransporte');

          DELETE FROM kima_facturas.documentos
          WHERE tipo IN ('GuiaRemessa', 'Guia de Remessa', 'GUIA_REMESSA', 'GuiaTransporte');

          UPDATE kima_facturas.series_numeracao
          SET tipo_documento = CASE
            WHEN tipo_documento IN ('Factura', 'FATURA', 'fatura') THEN 'Fatura'
            WHEN tipo_documento IN ('Factura-Recibo', 'FacturaRecibo', 'FATURA_RECIBO') THEN 'FaturaRecibo'
            WHEN tipo_documento IN ('Nota de Crédito', 'Nota_Credito', 'NotaCredito', 'NOTA_CREDITO') THEN 'NotaCredito'
            WHEN tipo_documento IN ('Nota de Débito', 'Nota_Debito', 'NotaDebito', 'NOTA_DEBITO') THEN 'NotaDebito'
            WHEN tipo_documento IN ('Factura pro-forma', 'Proforma', 'Orçamento', 'Orcamento', 'ORCAMENTO') THEN 'Orcamento'
            WHEN tipo_documento IN ('Recibo', 'RECIBO', 'recibo') THEN 'Recibo'
            ELSE 'Fatura'
          END
          WHERE tipo_documento NOT IN ('Fatura', 'FaturaRecibo', 'NotaCredito', 'NotaDebito', 'Orcamento', 'Recibo');

          UPDATE kima_facturas.documentos
          SET tipo = CASE
            WHEN tipo IN ('Factura', 'FATURA', 'fatura') THEN 'Fatura'
            WHEN tipo IN ('Factura-Recibo', 'FacturaRecibo', 'FATURA_RECIBO') THEN 'FaturaRecibo'
            WHEN tipo IN ('Nota de Crédito', 'Nota_Credito', 'NotaCredito', 'NOTA_CREDITO') THEN 'NotaCredito'
            WHEN tipo IN ('Nota de Débito', 'Nota_Debito', 'NotaDebito', 'NOTA_DEBITO') THEN 'NotaDebito'
            WHEN tipo IN ('Factura pro-forma', 'Proforma', 'Orçamento', 'Orcamento', 'ORCAMENTO') THEN 'Orcamento'
            WHEN tipo IN ('Recibo', 'RECIBO', 'recibo') THEN 'Recibo'
            ELSE 'Fatura'
          END
          WHERE tipo NOT IN ('Fatura', 'FaturaRecibo', 'NotaCredito', 'NotaDebito', 'Orcamento', 'Recibo');

          ALTER TABLE kima_facturas.series_numeracao 
            DROP CONSTRAINT IF EXISTS series_numeracao_tipo_documento_check;
          ALTER TABLE kima_facturas.series_numeracao 
            ADD CONSTRAINT series_numeracao_tipo_documento_check 
            CHECK (tipo_documento IN ('Fatura', 'FaturaRecibo', 'NotaCredito', 'NotaDebito', 'Orcamento', 'Recibo'));
          
          ALTER TABLE kima_facturas.documentos 
            DROP CONSTRAINT IF EXISTS documentos_tipo_check;
          ALTER TABLE kima_facturas.documentos 
            ADD CONSTRAINT documentos_tipo_check 
            CHECK (tipo IN ('Fatura', 'FaturaRecibo', 'NotaCredito', 'NotaDebito', 'Orcamento', 'Recibo'));

          ALTER TABLE kima_facturas.documentos 
            DROP CONSTRAINT IF EXISTS documentos_documento_referenciado_fkey;

          ALTER TABLE kima_facturas.documentos 
            ALTER COLUMN documento_referenciado TYPE TEXT;
        `
      }),
    });
    if (!res.ok) {
      console.warn('Falha na resposta ao atualizar constraints:', await res.text());
    }
  } catch (err) {
    console.warn('Erro ao atualizar constraints via Supabase API:', err);
  }
}

/** Série predefinida para um tipo de documento; cria a série "A" se não existir. */
export async function obterSeriePredefinida(companyId: string, tipo: string) {
  const { data: series } = await db
    .from('series_numeracao')
    .select('*')
    .eq('company_id', companyId)
    .eq('tipo_documento', tipo)
    .order('predefinida', { ascending: false })
    .order('serie', { ascending: true });

  if (series && series.length > 0) return series[0];

  let insertRes = await db
    .from('series_numeracao')
    .insert({
      company_id: companyId,
      serie: 'A',
      tipo_documento: tipo,
      proximo_numero: 1,
      ultimo_numero_utilizado: 0,
      ano: new Date().getFullYear(),
      predefinida: true,
    })
    .select()
    .single();

  if (insertRes.error && insertRes.error.message.includes('violates check constraint')) {
    await tentarAtualizarConstraintsTipoDocumento();
    insertRes = await db
      .from('series_numeracao')
      .insert({
        company_id: companyId,
        serie: 'A',
        tipo_documento: tipo,
        proximo_numero: 1,
        ultimo_numero_utilizado: 0,
        ano: new Date().getFullYear(),
        predefinida: true,
      })
      .select()
      .single();
  }

  if (insertRes.error) {
    console.warn('Série predefinida não pôde ser gravada em series_numeracao, usando fallback:', insertRes.error.message);
    return {
      id: `virtual-${tipo}-A`,
      serie: 'A',
      tipo_documento: tipo,
      proximo_numero: 1,
      ultimo_numero_utilizado: 0,
      ano: new Date().getFullYear(),
      predefinida: true,
    };
  }

  return insertRes.data;
}

// ─── MOVIMENTOS DE STOCK ─────────────────────────────────────────────────────

export async function registrarMovimentoStock(
  companyId: string,
  movimento: Omit<MovimentoStock, 'id'> & { artigoId: string }
) {
  const { data, error } = await db
    .from('movimentos_stock')
    .insert({
      company_id: companyId,
      artigo_id: movimento.artigoId,
      tipo: movimento.tipo,
      quantidade: String(movimento.quantidade),
      referencia: movimento.referencia,
      observacoes: movimento.observacoes || null,
      data: (movimento.data || new Date()).toISOString(),
    })
    .select()
    .single();
  if (error) throw new Error(error.message);

  const artigo = await obterArtigoPorId(companyId, movimento.artigoId);
  if (artigo) {
    let novoStock = artigo.stock ?? 0;
    if (movimento.tipo === 'Entrada') novoStock += Number(movimento.quantidade);
    else if (movimento.tipo === 'Saída') novoStock -= Number(movimento.quantidade);
    await db
      .from('artigos')
      .update({ stock: String(novoStock) })
      .eq('company_id', companyId)
      .eq('id', movimento.artigoId);
  }

  await registarAuditoria(companyId, 'CRIAR', 'MovimentoStock', data.id, null, data);
  return data;
}

// ─── LOGS DE AUDITORIA ───────────────────────────────────────────────────────

export async function obterLogsAuditoria(
  companyId: string,
  filtros?: { usuario?: string; entidade?: string; dataInicio?: Date; dataFim?: Date }
) {
  let query = db
    .from('logs_auditoria')
    .select('id, company_id, user_id, acao, entidade, entidade_id, alteracoes_anteriores, alteracoes_novas, created_at, endereco')
    .eq('company_id', companyId);
  if (filtros?.entidade) query = query.eq('entidade', filtros.entidade);
  if (filtros?.dataInicio) query = query.gte('created_at', filtros.dataInicio.toISOString());
  if (filtros?.dataFim) query = query.lte('created_at', filtros.dataFim.toISOString());
  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) throw new Error(error.message);

  return (data || []).map((l: any): LogAuditoria => ({
    id: l.id,
    usuario: l.user_id || undefined,
    acao: l.acao,
    entidade: l.entidade,
    entidadeId: l.entidade_id,
    alteracoesAnteriores: l.alteracoes_anteriores || undefined,
    alteracoesNovas: l.alteracoes_novas || undefined,
    timestamp: new Date(l.created_at),
    endereco: l.endereco || undefined,
  }));
}

// ─── KPIs / RELATÓRIOS ───────────────────────────────────────────────────────

export async function obterKPIsEmpresa(companyId: string) {
  const [docsResult, clientesResult] = await Promise.all([
    db
      .from('documentos')
      .select('status, total')
      .eq('company_id', companyId)
      .order('created_at', { ascending: false })
      .limit(200),
    db
      .from('clientes')
      .select('id', { count: 'exact', head: true })
      .eq('company_id', companyId)
      .eq('ativo', true),
  ]);

  const documentos = (docsResult.data || []) as any[];
  const totalClientes = clientesResult.count ?? 0;

  const faturasPagas = documentos.filter((d: any) => d.status === 'Pago');
  const faturasPendentes = documentos.filter((d: any) => d.status === 'Pendente');

  return {
    totalFaturado: faturasPagas.reduce((sum: number, f: any) => sum + Number(f.total), 0),
    faturasNaoPagasCount: faturasPendentes.length,
    valorNaoPago: faturasPendentes.reduce((sum: number, f: any) => sum + Number(f.total), 0),
    totalClientes,
  };
}

// ─── EMPRESA (configuração do módulo) ────────────────────────────────────────

export async function obterEmpresa(
  companyId: string
): Promise<ConfiguracaoEmpresa | null> {
  const [
    { data: company, error: companyError },
    { data: settingsRow, error: settingsError },
    { data: series, error: seriesError },
  ] = await Promise.all([
    publicDb
      .from('companies')
      .select('id, name, nif, created_at')
      .eq('id', companyId)
      .maybeSingle(),
    db
      .from('company_settings')
      .select('settings')
      .eq('company_id', companyId)
      .maybeSingle(),
    db
      .from('series_numeracao')
      .select('id, serie, tipo_documento, proximo_numero, ultimo_numero_utilizado, ano, predefinida')
      .eq('company_id', companyId),
  ]);
  if (companyError) throw new Error(companyError.message);
  if (settingsError) throw new Error(settingsError.message);
  if (seriesError) throw new Error(seriesError.message);
  if (!company) return null;

  const s = (settingsRow as any)?.settings || {};

  return {
    id: company.id,
    nomeEmpresa: company.name,
    nif: company.nif || '',
    morada: s.morada || '',
    telefone: s.telefone || '',
    email: s.email || '',
    website: s.website || undefined,
    logoUrl: s.logo_url || undefined,
    modeloDocumento: s.modelo_documento || "classico",
    corPrimaria: s.cor_primaria || "#2563EB",
    contaBancaria: s.conta_bancaria || undefined,
    banco: s.banco || undefined,
    inscricaoSocial: s.inscricao_social || undefined,
    nifRegional: s.nif_regional || undefined,
    softwareNome: s.software_nome || undefined,
    softwareCertificacaoNumero: s.software_certificacao_numero || undefined,
    diasVencimentoPadrao: s.dias_vencimento_padrao || 30,
    seriesPorTipo: (series || []).map((sr: any): SerieNumeracao => ({
      id: sr.id,
      serie: sr.serie,
      tipoDocumento: sr.tipo_documento,
      proximoNumero: sr.proximo_numero,
      ultimoNumeroUtilizado: sr.ultimo_numero_utilizado,
      ano: sr.ano || undefined,
      predefinida: sr.predefinida || false,
    })),
    ultimaAtualizacao: s.updated_at ? new Date(s.updated_at) : new Date(company.created_at),
    criadoEm: new Date(company.created_at),
  };
}

export async function atualizarEmpresa(
  companyId: string,
  dados: Partial<ConfiguracaoEmpresa>
) {
  const empresa = await obterEmpresa(companyId);

  const updateCompany: any = {};
  if (dados.nomeEmpresa !== undefined) updateCompany.name = dados.nomeEmpresa;
  if (dados.nif !== undefined) {
    const nifLimpo = dados.nif.trim();
    if (nifLimpo) {
      const { data: existente } = await publicDb
        .from('companies')
        .select('id, name, nif')
        .eq('nif', nifLimpo)
        .neq('id', companyId)
        .maybeSingle();

      if (existente) {
        throw new Error(`O NIF ${nifLimpo} já se encontra registado para a empresa "${existente.name}".`);
      }
    }
    updateCompany.nif = nifLimpo;
  }

  if (Object.keys(updateCompany).length > 0) {
    const { error } = await publicDb.from('companies').update(updateCompany).eq('id', companyId);
    if (error) throw new Error(error.message);
  }

  const base = empresa?.contaBancaria || undefined;
  const settings = {
    morada: dados.morada !== undefined ? dados.morada : empresa?.morada,
    telefone: dados.telefone !== undefined ? dados.telefone : empresa?.telefone,
    email: dados.email !== undefined ? dados.email : empresa?.email,
    website: dados.website !== undefined ? dados.website : empresa?.website,
    logo_url: dados.logoUrl !== undefined ? dados.logoUrl : empresa?.logoUrl,
    modelo_documento: dados.modeloDocumento !== undefined ? dados.modeloDocumento : empresa?.modeloDocumento || "classico",
    cor_primaria: dados.corPrimaria !== undefined ? dados.corPrimaria : empresa?.corPrimaria || "#2563EB",
    conta_bancaria: dados.contaBancaria !== undefined ? dados.contaBancaria : empresa?.contaBancaria || base,
    banco: dados.banco !== undefined ? dados.banco : empresa?.banco,
    inscricao_social: dados.inscricaoSocial !== undefined ? dados.inscricaoSocial : empresa?.inscricaoSocial,
    nif_regional: dados.nifRegional !== undefined ? dados.nifRegional : empresa?.nifRegional,
    // Identificação do software certificado AGT: é um valor FIXO do software
    // (certificação da Kima/AGT), não uma configuração editável da empresa.
    software_nome: dados.softwareNome !== undefined ? dados.softwareNome : SOFTWARE_NOME,
    software_certificacao_numero: dados.softwareCertificacaoNumero !== undefined ? dados.softwareCertificacaoNumero : SOFTWARE_CERTIFICACAO_AGT,
    dias_vencimento_padrao: dados.diasVencimentoPadrao !== undefined ? dados.diasVencimentoPadrao : empresa?.diasVencimentoPadrao || 30,
  };

  const { error } = await db
    .from('company_settings')
    .upsert({ company_id: companyId, settings }, { onConflict: "company_id" })
    .select()
    .single();
  if (error) throw new Error(error.message);

  return obterEmpresa(companyId);
}