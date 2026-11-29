
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'

const tema = {
  pagina: {
    minHeight: '100vh',
    background: '#0b0712',
    color: '#f5edff',
    padding: 18,
    fontFamily: 'Arial, sans-serif',
    boxSizing: 'border-box',
  },
  container: {
    maxWidth: 1100,
    margin: '0 auto',
  },
  painel: {
    background: '#171020',
    border: '1px solid #38234e',
    borderRadius: 18,
    padding: 18,
    marginTop: 18,
    boxSizing: 'border-box',
  },
  campo: {
    width: '100%',
    padding: 13,
    margin: '7px 0 15px',
    border: '1px solid #49315f',
    borderRadius: 10,
    background: '#0e0916',
    color: '#ffffff',
    fontSize: 16,
    boxSizing: 'border-box',
  },
  botao: {
    background: 'linear-gradient(135deg, #9333ea, #6d28d9)',
    color: '#ffffff',
    padding: '12px 16px',
    border: 0,
    borderRadius: 10,
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: 14,
  },
  botaoSecundario: {
    background: '#281936',
    color: '#e9d5ff',
    padding: '12px 16px',
    border: '1px solid #593878',
    borderRadius: 10,
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: 14,
  },
  textoFraco: {
    color: '#b8a6c9',
  },
  grade: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
    gap: 12,
    marginTop: 18,
  },
  cartao: {
    background: '#21152e',
    border: '1px solid #49315f',
    borderRadius: 16,
    padding: 18,
    minWidth: 0,
    boxSizing: 'border-box',
  },
  etiqueta: {
    display: 'block',
    color: '#d8c5e9',
    fontSize: 14,
    fontWeight: 'bold',
  },
}

export default function Admin() {
  const [sessao, setSessao] = useState(null)
  const [verificandoSessao, setVerificandoSessao] = useState(true)
  const [autorizado, setAutorizado] = useState(false)

  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [novoEmail, setNovoEmail] = useState('')
  const [novaSenha, setNovaSenha] = useState('')

  const [pedidos, setPedidos] = useState([])
  const [produtos, setProdutos] = useState([])
  const [adicionais, setAdicionais] = useState([])

  const [mensagem, setMensagem] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [aba, setAba] = useState('resumo')

  const [editando, setEditando] = useState(null)
  const [nome, setNome] = useState('')
  const [descricao, setDescricao] = useState('')
  const [categoria, setCategoria] = useState('')
  const [imagem, setImagem] = useState('')

  const [produtoId, setProdutoId] = useState('')
  const [tamanhoNome, setTamanhoNome] = useState('')
  const [volume, setVolume] = useState('')
  const [preco, setPreco] = useState('')

  const [extraNome, setExtraNome] = useState('')
  const [extraPreco, setExtraPreco] = useState('')

  useEffect(() => {
    let ativo = true

    async function iniciar() {
      const { data, error } = await supabase.auth.getSession()

      if (!ativo) return

      if (error) {
        setMensagem('Erro ao verificar sessão: ' + error.message)
      }

      setSessao(data?.session || null)
      setVerificandoSessao(false)
    }

    iniciar()

    const { data } = supabase.auth.onAuthStateChange(
      (_evento, session) => {
        setSessao(session)
        setVerificandoSessao(false)
      }
    )

    return () => {
      ativo = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    async function verificarAcesso() {
      setAutorizado(false)

      if (!sessao) {
        setMensagem('')
        setPedidos([])
        setProdutos([])
        setAdicionais([])
        return
      }

      if (sessao.user.app_metadata?.role !== 'admin') {
        setMensagem('Esta conta não possui permissão de administrador.')
        return
      }

      setAutorizado(true)
      setNovoEmail(sessao.user.email || '')

      await carregarPedidos()
      await carregarCatalogo()
    }

    verificarAcesso()
  }, [sessao])

  async function carregarPedidos() {
    const { data, error } = await supabase
      .from('pedidos')
      .select('*')
      .order('criado_em', { ascending: false })

    if (error) {
      setMensagem('Erro ao carregar pedidos: ' + error.message)
      return
    }

    setPedidos(data || [])
  }

  async function carregarCatalogo() {
    const { data, error } = await supabase
      .from('produtos')
      .select('*, tamanhos(*)')
      .order('criado_em', { ascending: false })

    if (error) {
      setMensagem('Erro ao carregar produtos: ' + error.message)
      return
    }

    const { data: extras, error: erroExtras } = await supabase
      .from('adicionais')
      .select('*')
      .order('nome')

    if (erroExtras) {
      setMensagem('Erro ao carregar adicionais: ' + erroExtras.message)
      return
    }

    setProdutos(data || [])
    setAdicionais(extras || [])
  }

  async function atualizarTudo() {
    setCarregando(true)
    setMensagem('Atualizando painel...')

    try {
      await carregarPedidos()
      await carregarCatalogo()
      setMensagem('Painel atualizado!')
    } finally {
      setCarregando(false)
    }
  }

  async function entrar(e) {
    e.preventDefault()
    setCarregando(true)
    setMensagem('Verificando acesso...')

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha,
    })

    if (error) {
      setMensagem('Erro no login: ' + error.message)
    } else {
      setSenha('')
      setMensagem('Login realizado. Verificando permissões...')
    }

    setCarregando(false)
  }

  async function sair() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMensagem('Erro ao sair: ' + error.message)
      return
    }

    setSessao(null)
    setAutorizado(false)
    setPedidos([])
    setProdutos([])
    setAdicionais([])
    setMensagem('Você saiu do painel.')
  }

  async function atualizarStatus(id, status) {
    const { error } = await supabase
      .from('pedidos')
      .update({ status })
      .eq('id', id)

    if (error) {
      alert('Erro ao atualizar pedido: ' + error.message)
      return
    }

    setPedidos(lista =>
      lista.map(p => p.id === id ? { ...p, status } : p)
    )
  }

  function limparProduto() {
    setEditando(null)
    setNome('')
    setDescricao('')
    setCategoria('')
    setImagem('')
  }

  function editarProduto(p) {
    setEditando(p.id)
    setNome(p.nome || '')
    setDescricao(p.descricao || '')
    setCategoria(p.categoria || '')
    setImagem(p.imagem_url || '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function salvarProduto(e) {
    e.preventDefault()

    const dados = {
      nome: nome.trim(),
      descricao: descricao.trim(),
      categoria: categoria.trim(),
      imagem_url: imagem.trim() || null,
    }

    if (!dados.nome) {
      alert('Informe o nome do produto.')
      return
    }

    const resultado = editando
      ? await supabase
          .from('produtos')
          .update(dados)
          .eq('id', editando)
      : await supabase
          .from('produtos')
          .insert({
            ...dados,
            ativo: true,
          })

    if (resultado.error) {
      alert('Erro ao salvar produto: ' + resultado.error.message)
      return
    }

    alert(editando ? 'Produto atualizado!' : 'Produto cadastrado!')
    limparProduto()
    await carregarCatalogo()
  }

  async function ativarProduto(p) {
    const { error } = await supabase
      .from('produtos')
      .update({ ativo: !p.ativo })
      .eq('id', p.id)

    if (error) {
      alert('Erro: ' + error.message)
      return
    }

    await carregarCatalogo()
  }

  async function adicionarTamanho(e) {
    e.preventDefault()

    if (!produtoId || !tamanhoNome.trim() || Number(volume) <= 0 || Number(preco) < 0) {
      alert('Confira os dados do tamanho.')
      return
    }

    const { error } = await supabase.from('tamanhos').insert({
      produto_id: produtoId,
      nome: tamanhoNome.trim(),
      volume_ml: Number(volume),
      preco: Number(preco),
      ativo: true,
    })

    if (error) {
      alert('Erro ao adicionar tamanho: ' + error.message)
      return
    }

    alert('Tamanho adicionado!')
    setProdutoId('')
    setTamanhoNome('')
    setVolume('')
    setPreco('')
    await carregarCatalogo()
  }

  async function editarTamanho(t) {
    const novoNome = prompt('Nome do tamanho:', t.nome)
    if (novoNome === null) return

    const novoVolume = prompt('Volume em ml:', t.volume_ml)
    if (novoVolume === null) return

    const novoPreco = prompt('Preço em reais:', t.preco)
    if (novoPreco === null) return

    if (!novoNome.trim() || Number(novoVolume) <= 0 || novoPreco.trim() === '' || Number(novoPreco) < 0) {
      alert('Confira os dados informados.')
      return
    }

    const { error } = await supabase
      .from('tamanhos')
      .update({
        nome: novoNome.trim(),
        volume_ml: Number(novoVolume),
        preco: Number(novoPreco),
      })
      .eq('id', t.id)

    if (error) {
      alert('Erro ao editar tamanho: ' + error.message)
      return
    }

    alert('Tamanho atualizado!')
    await carregarCatalogo()
  }

  async function removerTamanho(t) {
    if (!confirm(`Deseja remover o tamanho ${t.nome}?`)) return

    const { error } = await supabase
      .from('tamanhos')
      .delete()
      .eq('id', t.id)

    if (error) {
      alert('Erro ao remover tamanho: ' + error.message)
      return
    }

    alert('Tamanho removido!')
    await carregarCatalogo()
  }

  async function adicionarAdicional(e) {
    e.preventDefault()

    if (!extraNome.trim() || extraPreco === '' || Number(extraPreco) < 0) {
      alert('Informe o nome e o preço do adicional.')
      return
    }

    const { error } = await supabase
      .from('adicionais')
      .insert({
        nome: extraNome.trim(),
        preco: Number(extraPreco),
        ativo: true,
      })

    if (error) {
      alert('Erro ao cadastrar adicional: ' + error.message)
      return
    }

    alert('Adicional cadastrado!')
    setExtraNome('')
    setExtraPreco('')
    await carregarCatalogo()
  }

  async function editarAdicional(item) {
    const novoNome = prompt('Nome do adicional:', item.nome)
    if (novoNome === null) return

    const novoPreco = prompt('Preço em reais:', item.preco)
    if (novoPreco === null) return

    if (!novoNome.trim() || novoPreco.trim() === '' || Number(novoPreco) < 0) {
      alert('Confira os dados informados.')
      return
    }

    const { error } = await supabase
      .from('adicionais')
      .update({
        nome: novoNome.trim(),
        preco: Number(novoPreco),
      })
      .eq('id', item.id)

    if (error) {
      alert('Erro ao editar adicional: ' + error.message)
      return
    }

    alert('Adicional atualizado!')
    await carregarCatalogo()
  }

  async function ativarAdicional(item) {
    const { error } = await supabase
      .from('adicionais')
      .update({ ativo: !item.ativo })
      .eq('id', item.id)

    if (error) {
      alert('Erro ao alterar adicional: ' + error.message)
      return
    }

    await carregarCatalogo()
  }

  async function atualizarConta(e) {
    e.preventDefault()

    const alteracoes = {}

    if (novoEmail.trim() && novoEmail.trim() !== sessao.user.email) {
      alteracoes.email = novoEmail.trim()
    }

    if (novaSenha.trim()) {
      alteracoes.password = novaSenha
    }

    if (!Object.keys(alteracoes).length) {
      alert('Informe um novo e-mail ou uma nova senha.')
      return
    }

    setCarregando(true)

    const { error } = await supabase.auth.updateUser(alteracoes)

    if (error) {
      alert('Erro ao atualizar conta: ' + error.message)
    } else {
      alert('Alteração solicitada! Verifique seu e-mail caso seja solicitada confirmação.')
      setNovaSenha('')
    }

    setCarregando(false)
  }

  function dinheiro(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    })
  }

  function telefoneWhatsApp(numero) {
    return String(numero || '').replace(/\D/g, '')
  }

  function statusNormalizado(status) {
    return String(status || '').toLowerCase().trim()
  }

  function mostrarItens(itens) {
    if (!Array.isArray(itens)) return null

    return itens.map((item, i) => (
      <div
        key={i}
        style={{
          padding: '10px 0',
          borderBottom: '1px solid #38234e',
        }}
      >
        <strong>{item.produto || item.nome || 'Produto'}</strong>
        <p style={tema.textoFraco}>
          Quantidade: {item.quantidade || 1}
        </p>
        <p style={tema.textoFraco}>
          Tamanho: {item.tamanho || 'Não informado'}
        </p>

        {item.adicionais?.length > 0 && (
          <p style={tema.textoFraco}>
            Adicionais: {item.adicionais.map(a =>
              typeof a === 'string' ? a : a.nome
            ).join(', ')}
          </p>
        )}

        <p>
          Subtotal: {dinheiro(
            item.subtotal ??
            (Number(item.preco_unitario || 0) * Number(item.quantidade || 1))
          )}
        </p>
      </div>
    ))
  }

  const pedidosPendentes = pedidos.filter(p =>
    ['pendente', 'recebido'].includes(statusNormalizado(p.status))
  ).length

  const faturamento = pedidos.reduce(
    (total, p) => total + Number(p.valor_total || 0),
    0
  )

  const produtosAtivos = produtos.filter(p => p.ativo).length

  const abas = [
    { id: 'resumo', nome: 'Resumo', icone: '📊' },
    { id: 'produtos', nome: 'Produtos', icone: '🛍️' },
    { id: 'pedidos', nome: 'Pedidos', icone: '📦' },
    { id: 'adicionais', nome: 'Adicionais', icone: '🍓' },
    { id: 'conta', nome: 'Conta', icone: '⚙️' },
  ]

  if (verificandoSessao) {
    return (
      <main style={tema.pagina}>
        <div style={{ ...tema.container, ...tema.painel }}>
          <h2>Couto's Açaí 💜</h2>
          <p style={tema.textoFraco}>Verificando acesso administrativo...</p>
        </div>
      </main>
    )
  }

  if (!autorizado) {
    return (
      <main style={tema.pagina}>
        <div
          style={{
            ...tema.painel,
            maxWidth: 440,
            margin: '55px auto',
            padding: 24,
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div style={{ fontSize: 48 }}>💜</div>
            <h1 style={{ marginBottom: 5 }}>Couto's Açaí</h1>
            <p style={tema.textoFraco}>Painel administrativo</p>
          </div>

          {sessao ? (
            <>
              <p>{mensagem || 'Acesso não autorizado.'}</p>
              <button style={tema.botao} onClick={sair}>
                Sair da conta
              </button>
            </>
          ) : (
            <form onSubmit={entrar}>
              <label style={tema.etiqueta}>E-mail do administrador</label>
              <input
                style={tema.campo}
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="Seu e-mail"
                required
              />

              <label style={tema.etiqueta}>Senha</label>
              <input
                style={tema.campo}
                type="password"
                value={senha}
                onChange={e => setSenha(e.target.value)}
                placeholder="Sua senha"
                required
              />

              <button
                type="submit"
                style={{ ...tema.botao, width: '100%' }}
                disabled={carregando}
              >
                {carregando ? 'Entrando...' : 'Entrar no painel'}
              </button>
            </form>
          )}

          {mensagem && (
            <p style={{ ...tema.textoFraco, marginTop: 16 }}>
              {mensagem}
            </p>
          )}
        </div>
      </main>
    )
  }

  return (
    <main style={tema.pagina}>
      <div style={tema.container}>
        <header
          style={{
            ...tema.painel,
            marginTop: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 14,
          }}
        >
          <div>
            <h1 style={{ margin: 0, color: '#e9d5ff' }}>
              Couto's Açaí 💜
            </h1>
            <p style={{ ...tema.textoFraco, marginBottom: 0 }}>
              Central de administração
            </p>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              style={tema.botaoSecundario}
              onClick={() => {
                window.location.href = '/'
              }}
            >
              ← Voltar à loja
            </button>

            <button style={tema.botaoSecundario} onClick={sair}>
              Sair da conta
            </button>
          </div>
        </header>

        <nav
          style={{
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            padding: '16px 0 4px',
          }}
        >
          {abas.map(item => (
            <button
              key={item.id}
              onClick={() => setAba(item.id)}
              style={{
                ...(aba === item.id ? tema.botao : tema.botaoSecundario),
                whiteSpace: 'nowrap',
              }}
            >
              {item.icone} {item.nome}
            </button>
          ))}
        </nav>

        <div
          style={{
            ...tema.painel,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <strong>Painel atualizado</strong>
            <p style={{ ...tema.textoFraco, margin: '5px 0 0' }}>
              Administrador: {sessao.user.email}
            </p>
          </div>

          <button
            style={tema.botao}
            onClick={atualizarTudo}
            disabled={carregando}
          >
            {carregando ? 'Atualizando...' : '🔄 Atualizar painel'}
          </button>
        </div>

        {mensagem && (
          <div
            style={{
              ...tema.painel,
              color: '#e9d5ff',
              borderColor: '#7542a0',
            }}
          >
            {mensagem}
          </div>
        )}

        {aba === 'resumo' && (
          <>
            <h2 style={{ marginTop: 24 }}>Visão geral</h2>
            <p style={tema.textoFraco}>
              Acompanhe o movimento da sua loja.
            </p>

            <section style={tema.grade}>
              <div style={tema.cartao}>
                <p style={tema.textoFraco}>Total de pedidos</p>
                <h2 style={{ fontSize: 32, margin: '8px 0', color: '#d8b4fe' }}>
                  {pedidos.length}
                </h2>
                <small style={tema.textoFraco}>Pedidos registrados</small>
              </div>

              <div style={tema.cartao}>
                <p style={tema.textoFraco}>Pendentes</p>
                <h2 style={{ fontSize: 32, margin: '8px 0', color: '#fbbf24' }}>
                  {pedidosPendentes}
                </h2>
                <small style={tema.textoFraco}>Aguardando andamento</small>
              </div>

              <div style={tema.cartao}>
                <p style={tema.textoFraco}>Valor dos pedidos</p>
                <h2 style={{ fontSize: 26, margin: '8px 0', color: '#86efac' }}>
                  {dinheiro(faturamento)}
                </h2>
                <small style={tema.textoFraco}>Soma dos pedidos registrados</small>
              </div>

              <div style={tema.cartao}>
                <p style={tema.textoFraco}>Produtos ativos</p>
                <h2 style={{ fontSize: 32, margin: '8px 0', color: '#67e8f9' }}>
                  {produtosAtivos}
                </h2>
                <small style={tema.textoFraco}>Disponíveis no catálogo</small>
              </div>
            </section>

            <section style={tema.painel}>
              <h2>Pedidos recentes</h2>

              {pedidos.length === 0 ? (
                <p style={tema.textoFraco}>Nenhum pedido recebido ainda.</p>
              ) : (
                pedidos.slice(0, 5).map(p => (
                  <div
                    key={p.id}
                    style={{
                      padding: 13,
                      borderBottom: '1px solid #38234e',
                    }}
                  >
                    <strong>Pedido #{String(p.id).slice(0, 8)}</strong>
                    <p style={tema.textoFraco}>
                      {p.cliente_nome || 'Cliente'} — {dinheiro(p.valor_total)}
                    </p>
                    <p>Status: {p.status || 'Pendente'}</p>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {aba === 'produtos' && (
          <>
            <h2 style={{ marginTop: 24 }}>Gerenciar produtos</h2>

            <section style={tema.painel}>
              <h3>{editando ? 'Editar produto' : 'Cadastrar produto'}</h3>

              <form onSubmit={salvarProduto}>
                <label style={tema.etiqueta}>Nome do produto</label>
                <input
                  style={tema.campo}
                  value={nome}
                  onChange={e => setNome(e.target.value)}
                  placeholder="Ex.: Açaí tradicional"
                  required
                />

                <label style={tema.etiqueta}>Descrição</label>
                <textarea
                  style={{ ...tema.campo, minHeight: 90 }}
                  value={descricao}
                  onChange={e => setDescricao(e.target.value)}
                  placeholder="Descrição do produto"
                />

                <label style={tema.etiqueta}>Categoria</label>
                <input
                  style={tema.campo}
                  value={categoria}
                  onChange={e => setCategoria(e.target.value)}
                  placeholder="Ex.: Açaí, bebidas, sobremesas"
                />

                <label style={tema.etiqueta}>URL da imagem</label>
                <input
                  style={tema.campo}
                  value={imagem}
                  onChange={e => setImagem(e.target.value)}
                  placeholder="https://..."
                />

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  <button style={tema.botao} type="submit">
                    {editando ? 'Salvar alterações' : 'Cadastrar produto'}
                  </button>

                  {editando && (
                    <button
                      type="button"
                      style={tema.botaoSecundario}
                      onClick={limparProduto}
                    >
                      Cancelar edição
                    </button>
                  )}
                </div>
              </form>
            </section>

            <section style={tema.painel}>
              <h3>Adicionar tamanho a um produto</h3>

              <form onSubmit={adicionarTamanho}>
                <label style={tema.etiqueta}>Produto</label>
                <select
                  style={tema.campo}
                  value={produtoId}
                  onChange={e => setProdutoId(e.target.value)}
                  required
                >
                  <option value="">Selecione um produto</option>
                  {produtos.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.nome}
                    </option>
                  ))}
                </select>

                <label style={tema.etiqueta}>Nome do tamanho</label>
                <input
                  style={tema.campo}
                  value={tamanhoNome}
                  onChange={e => setTamanhoNome(e.target.value)}
                  placeholder="Ex.: Pequeno, médio ou grande"
                  required
                />

                <label style={tema.etiqueta}>Volume em ml</label>
                <input
                  style={tema.campo}
                  type="number"
                  min="1"
                  value={volume}
                  onChange={e => setVolume(e.target.value)}
                  placeholder="Ex.: 300"
                  required
                />

                <label style={tema.etiqueta}>Preço em reais</label>
                <input
                  style={tema.campo}
                  type="number"
                  min="0"
                  step="0.01"
                  value={preco}
                  onChange={e => setPreco(e.target.value)}
                  placeholder="Ex.: 15.00"
                  required
                />

                <button style={tema.botao} type="submit">
                  Adicionar tamanho
                </button>
              </form>
            </section>

            <h3>Produtos cadastrados</h3>

            {produtos.length === 0 ? (
              <p style={tema.textoFraco}>Nenhum produto cadastrado.</p>
            ) : (
              produtos.map(p => (
                <section key={p.id} style={tema.painel}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div>
                      <h3 style={{ margin: '0 0 6px' }}>{p.nome}</h3>
                      <p style={tema.textoFraco}>{p.descricao}</p>
                      <p style={tema.textoFraco}>
                        Categoria: {p.categoria || 'Não informada'}
                      </p>
                      <p>
                        Situação: {p.ativo ? 'Ativo' : 'Desativado'}
                      </p>
                    </div>

                    {p.imagem_url && (
                      <img
                        src={p.imagem_url}
                        alt={p.nome}
                        style={{
                          width: 90,
                          height: 90,
                          objectFit: 'cover',
                          borderRadius: 12,
                        }}
                      />
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      style={tema.botao}
                      onClick={() => editarProduto(p)}
                    >
                      Editar produto
                    </button>

                    <button
                      style={tema.botaoSecundario}
                      onClick={() => ativarProduto(p)}
                    >
                      {p.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>

                  <h4>Tamanhos</h4>

                  {(p.tamanhos || []).length === 0 ? (
                    <p style={tema.textoFraco}>Nenhum tamanho cadastrado.</p>
                  ) : (
                    (p.tamanhos || []).map(t => (
                      <div
                        key={t.id}
                        style={{
                          padding: 10,
                          borderBottom: '1px solid #38234e',
                        }}
                      >
                        <strong>{t.nome}</strong>
                        <p style={tema.textoFraco}>
                          {t.volume_ml} ml — {dinheiro(t.preco)}
                        </p>

                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            style={tema.botaoSecundario}
                            onClick={() => editarTamanho(t)}
                          >
                            Editar
                          </button>

                          <button
                            style={tema.botaoSecundario}
                            onClick={() => removerTamanho(t)}
                          >
                            Remover
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </section>
              ))
            )}
          </>
        )}

        {aba === 'pedidos' && (
          <>
            <h2 style={{ marginTop: 24 }}>Gerenciar pedidos</h2>

            {pedidos.length === 0 ? (
              <section style={tema.painel}>
                <p style={tema.textoFraco}>Nenhum pedido recebido ainda.</p>
              </section>
            ) : (
              pedidos.map(p => (
                <section key={p.id} style={tema.painel}>
                  <h3>Pedido #{String(p.id).slice(0, 8)}</h3>

                  <p>
                    <strong>Cliente:</strong> {p.cliente_nome || 'Não informado'}
                  </p>

                  <p>
                    <strong>Telefone:</strong> {p.cliente_telefone || p.telefone || 'Não informado'}
                  </p>

                  <p>
                    <strong>Endereço:</strong> {p.endereco || 'Não informado'}
                  </p>

                  <p>
                    <strong>Data:</strong>{' '}
                    {p.criado_em
                      ? new Date(p.criado_em).toLocaleString('pt-BR')
                      : 'Não informada'}
                  </p>

                  <h4>Itens do pedido</h4>
                  {mostrarItens(p.itens)}

                  <h3 style={{ color: '#86efac' }}>
                    Total: {dinheiro(p.valor_total)}
                  </h3>

                  <label style={tema.etiqueta}>Status do pedido</label>
                  <select
                    style={tema.campo}
                    value={p.status || 'pendente'}
                    onChange={e => atualizarStatus(p.id, e.target.value)}
                  >
                    <option value="pendente">Pendente</option>
                    <option value="recebido">Recebido</option>
                    <option value="preparando">Preparando</option>
                    <option value="saiu para entrega">Saiu para entrega</option>
                    <option value="concluido">Concluído</option>
                    <option value="cancelado">Cancelado</option>
                  </select>

                  {(p.cliente_telefone || p.telefone) && (
                    <button
                      style={tema.botao}
                      onClick={() => {
                        const numero = telefoneWhatsApp(
                          p.cliente_telefone || p.telefone
                        )

                        window.open(
                          `https://wa.me/55${numero}`,
                          '_blank'
                        )
                      }}
                    >
                      Conversar pelo WhatsApp
                    </button>
                  )}
                </section>
              ))
            )}
          </>
        )}

        {aba === 'adicionais' && (
          <>
            <h2 style={{ marginTop: 24 }}>Gerenciar adicionais</h2>

            <section style={tema.painel}>
              <h3>Cadastrar adicional</h3>

              <form onSubmit={adicionarAdicional}>
                <label style={tema.etiqueta}>Nome do adicional</label>
                <input
                  style={tema.campo}
                  value={extraNome}
                  onChange={e => setExtraNome(e.target.value)}
                  placeholder="Ex.: Leite em pó"
                  required
                />

                <label style={tema.etiqueta}>Preço em reais</label>
                <input
                  style={tema.campo}
                  type="number"
                  min="0"
                  step="0.01"
                  value={extraPreco}
                  onChange={e => setExtraPreco(e.target.value)}
                  placeholder="Ex.: 3.00"
                  required
                />

                <button style={tema.botao} type="submit">
                  Cadastrar adicional
                </button>
              </form>
            </section>

            <h3>Adicionais cadastrados</h3>

            {adicionais.length === 0 ? (
              <p style={tema.textoFraco}>Nenhum adicional cadastrado.</p>
            ) : (
              adicionais.map(item => (
                <section key={item.id} style={tema.painel}>
                  <h3>{item.nome}</h3>
                  <p style={tema.textoFraco}>
                    Preço: {dinheiro(item.preco)}
                  </p>
                  <p>
                    Situação: {item.ativo ? 'Ativo' : 'Desativado'}
                  </p>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      style={tema.botao}
                      onClick={() => editarAdicional(item)}
                    >
                      Editar
                    </button>

                    <button
                      style={tema.botaoSecundario}
                      onClick={() => ativarAdicional(item)}
                    >
                      {item.ativo ? 'Desativar' : 'Ativar'}
                    </button>
                  </div>
                </section>
              ))
            )}
          </>
        )}

        {aba === 'conta' && (
          <>
            <h2 style={{ marginTop: 24 }}>Configurações da conta</h2>

            <section style={tema.painel}>
              <h3>Alterar e-mail e senha do administrador</h3>

              <p style={tema.textoFraco}>
                E-mail atual: {sessao.user.email}
              </p>

              <form onSubmit={atualizarConta}>
                <label style={tema.etiqueta}>Novo e-mail</label>
                <input
                  style={tema.campo}
                  type="email"
                  value={novoEmail}
                  onChange={e => setNovoEmail(e.target.value)}
                  placeholder="Digite o novo e-mail"
                />

                <label style={tema.etiqueta}>Nova senha</label>
                <input
                  style={tema.campo}
                  type="password"
                  value={novaSenha}
                  onChange={e => setNovaSenha(e.target.value)}
                  placeholder="Digite a nova senha"
                />

                <button
                  style={tema.botao}
                  type="submit"
                  disabled={carregando}
                >
                  {carregando ? 'Salvando...' : 'Atualizar conta'}
                </button>
              </form>
            </section>
          </>
        )}

        <footer
          style={{
            textAlign: 'center',
            padding: '30px 10px',
            color: '#b8a6c9',
          }}
        >
          <p>Couto's Açaí 💜</p>
          <small>Painel administrativo</small>
        </footer>
      </div>
    </main>
  )
}

