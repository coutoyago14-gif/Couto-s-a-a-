
import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import Admin from './Admin'
import './App.css'

const WHATSAPP = '5521969514122'

const estilo = {
  pagina: {
    minHeight: '100vh',
    padding: '24px 0',
    color: '#f5efff',
  },
  painel: {
    background: 'rgba(25,15,39,.88)',
    border: '1px solid rgba(192,132,252,.25)',
    borderRadius: 18,
    padding: 20,
    marginBottom: 20,
  },
  campo: {
    width: '100%',
    padding: 13,
    margin: '7px 0 14px',
    borderRadius: 10,
    border: '1px solid #633b83',
    background: '#100b19',
    color: 'white',
    boxSizing: 'border-box',
  },
  botao: {
    padding: '12px 18px',
    border: 0,
    borderRadius: 10,
    background: 'linear-gradient(135deg,#9333ea,#c026d3)',
    color: 'white',
    fontWeight: 700,
    margin: 5,
    cursor: 'pointer',
  },
  secundario: {
    padding: '11px 16px',
    border: '1px solid #9b59c8',
    borderRadius: 10,
    background: 'transparent',
    color: '#e9d5ff',
    margin: 5,
    cursor: 'pointer',
  },
  fraco: {
    color: '#b9a9ca',
  },
}

const dinheiro = valor =>
  Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  })

function Loja() {
  const [sessao, setSessao] = useState(null)
  const [carregando, setCarregando] = useState(true)
  const [carregandoCatalogo, setCarregandoCatalogo] = useState(true)
  const [carregandoPedidos, setCarregandoPedidos] = useState(false)

  const [produtos, setProdutos] = useState([])
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('Todos')
  const [adicionais, setAdicionais] = useState([])
  const [carrinho, setCarrinho] = useState([])

  const [produtoAtual, setProdutoAtual] = useState(null)
  const [tamanhoAtual, setTamanhoAtual] = useState(null)
  const [extras, setExtras] = useState([])
  const [quantidade, setQuantidade] = useState(1)

  const [pedidos, setPedidos] = useState([])
  const [aba, setAba] = useState('loja')
  const [tema, setTema] = useState(() => localStorage.getItem('coutos-tema') || 'escuro')
  const [notificacoes, setNotificacoes] = useState(() => localStorage.getItem('coutos-notificacoes') !== 'false')

  const [modo, setModo] = useState('login')

  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [telefone, setTelefone] = useState('')

  const [enderecoSalvo, setEnderecoSalvo] = useState('')
  const [enderecoPedido, setEnderecoPedido] = useState('')

  const [entrega, setEntrega] = useState('Entrega')
  const [pagamento, setPagamento] = useState('Pix')
  const [observacao, setObservacao] = useState('')

  const [mensagem, setMensagem] = useState('')
  const [enviando, setEnviando] = useState(false)


  useEffect(() => {
    document.documentElement.dataset.theme = tema
    localStorage.setItem('coutos-tema', tema)
  }, [tema])

  useEffect(() => {
    localStorage.setItem('coutos-notificacoes', String(notificacoes))
  }, [notificacoes])

  const produtosFiltrados = produtos.filter((produto) => {
    if (categoriaSelecionada === 'Todos') return true

    const texto = `${produto.nome || ''} ${produto.descricao || ''}`.toLowerCase()

    const palavras = {
      'Açaí': ['açaí', 'acai'],
      'Cremes': ['creme', 'cupuaçu', 'cupuaçu', 'ninho', 'maracujá'],
      'Combos': ['combo', 'kit', 'promoção'],
      'Bebidas': ['bebida', 'suco', 'água', 'refrigerante', 'milk-shake']
    }

    return (palavras[categoriaSelecionada] || [])
      .some(palavra => texto.includes(palavra))
  })

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) return

    let ativo = true

    async function verificarSessao() {
      const { data, error } = await supabase.auth.getSession()

      if (!ativo) return

      if (error) {
        setMensagem('Erro ao verificar sessão: ' + error.message)
      }

      setSessao(data?.session || null)
      setCarregando(false)
    }

    verificarSessao()

    const { data } = supabase.auth.onAuthStateChange(
      (_evento, session) => {
        setSessao(session)
      }
    )

    return () => {
      ativo = false
      data.subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (window.location.pathname.startsWith('/admin')) return

    carregarCatalogo()
  }, [])

  useEffect(() => {
    if (!sessao?.user) {
      setPedidos([])
      return
    }

    carregarPerfil(sessao.user.id)
    carregarPedidos(sessao.user.id)
  }, [sessao?.user?.id])

  async function carregarCatalogo() {
    setCarregandoCatalogo(true)

    const [produtosResposta, adicionaisResposta] = await Promise.all([
      supabase
        .from('produtos')
        .select('*, tamanhos(*)')
        .eq('ativo', true)
        .order('criado_em', { ascending: false }),

      supabase
        .from('adicionais')
        .select('*')
        .eq('ativo', true)
        .order('nome'),
    ])

    if (produtosResposta.error) {
      setMensagem(
        'Erro ao carregar produtos: ' + produtosResposta.error.message
      )
    } else {
      setProdutos(produtosResposta.data || [])
    }

    if (adicionaisResposta.error) {
      setMensagem(
        'Erro ao carregar adicionais: ' +
        adicionaisResposta.error.message
      )
    } else {
      setAdicionais(adicionaisResposta.data || [])
    }

    setCarregandoCatalogo(false)
  }

  async function carregarPerfil(id) {
    const { data, error } = await supabase
      .from('clientes')
      .select('*')
      .eq('id', id)
      .maybeSingle()

    if (error) {
      setMensagem('Erro ao carregar perfil: ' + error.message)
      return
    }

    if (data) {
      setNome(data.nome || '')
      setTelefone(data.telefone || '')
      setEnderecoSalvo(data.endereco || '')
      setEnderecoPedido(data.endereco || '')
    }
  }

  async function carregarPedidos(id) {
    setCarregandoPedidos(true)

    const { data, error } = await supabase
      .from('pedidos')
      .select('*')
      .eq('cliente_id', id)
      .order('criado_em', { ascending: false })

    if (error) {
      setMensagem('Erro ao carregar pedidos: ' + error.message)
    } else {
      setPedidos(data || [])
    }

    setCarregandoPedidos(false)
  }

  async function entrar(evento) {
    evento.preventDefault()
    setMensagem('')

    if (!email.trim() || !senha) {
      setMensagem('Informe seu e-mail e sua senha.')
      return
    }

    if (modo === 'cadastro') {
      if (!nome.trim() || !telefone.trim() || !enderecoSalvo.trim()) {
        setMensagem('Preencha nome, telefone e endereço.')
        return
      }
    }

    setEnviando(true)

    try {
      if (modo === 'cadastro') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            data: {
              nome: nome.trim(),
              telefone: telefone.trim(),
              endereco: enderecoSalvo.trim(),
            },
          },
        })

        if (error) {
          setMensagem('Erro no cadastro: ' + error.message)
        } else if (data.session) {
          setMensagem('Conta criada com sucesso!')
          setAba('loja')
        } else {
          setMensagem(
            'Cadastro realizado! Confira seu e-mail para confirmar a conta antes de entrar.'
          )
          setModo('login')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha,
        })

        if (error) {
          setMensagem('Erro ao entrar: ' + error.message)
        } else {
          setMensagem('Login realizado com sucesso!')
          setAba('loja')
          setSenha('')
        }
      }
    } catch (error) {
      setMensagem('Ocorreu um erro: ' + error.message)
    } finally {
      setEnviando(false)
    }
  }

  async function sair() {
    const { error } = await supabase.auth.signOut()

    if (error) {
      setMensagem('Erro ao sair: ' + error.message)
      return
    }

    setSessao(null)
    setCarrinho([])
    setPedidos([])
    setNome('')
    setTelefone('')
    setEnderecoSalvo('')
    setEnderecoPedido('')
    setSenha('')
    setAba('loja')
    setMensagem('Você saiu da sua conta.')
  }

  function abrirProduto(produto) {
    const tamanhosAtivos = (produto.tamanhos || []).filter(
      tamanho => tamanho.ativo !== false
    )

    setProdutoAtual(produto)
    setTamanhoAtual(tamanhosAtivos[0] || null)
    setExtras([])
    setQuantidade(1)
  }

  function alternarExtra(extra) {
    setExtras(atual =>
      atual.some(item => item.id === extra.id)
        ? atual.filter(item => item.id !== extra.id)
        : [...atual, extra]
    )
  }

  function adicionarCarrinho() {
    if (!produtoAtual || !tamanhoAtual) {
      setMensagem('Este produto ainda não possui tamanho disponível.')
      return
    }

    const item = {
      produto_id: produtoAtual.id,
      nome: produtoAtual.nome,
      tamanho: tamanhoAtual.nome,
      tamanho_id: tamanhoAtual.id,
      preco:
        Number(tamanhoAtual.preco) +
        extras.reduce((soma, extra) => soma + Number(extra.preco), 0),
      quantidade: Math.max(1, Math.floor(Number(quantidade) || 1)),
      adicionais: extras.map(extra => ({
        nome: extra.nome,
        preco: Number(extra.preco),
      })),
    }

    setCarrinho(atual => [...atual, item])
    setProdutoAtual(null)
    setMensagem('Produto adicionado ao carrinho!')
  }

  function removerCarrinho(indice) {
    setCarrinho(atual => atual.filter((_, i) => i !== indice))
  }

  const total = useMemo(
    () =>
      carrinho.reduce(
        (soma, item) => soma + item.preco * item.quantidade,
        0
      ),
    [carrinho]
  )

  async function salvarPerfil(evento) {
    evento.preventDefault()

    if (!sessao?.user?.id) return

    setMensagem('Salvando seus dados...')

    const { error } = await supabase
      .from('clientes')
      .update({
        nome,
        telefone,
        endereco: enderecoSalvo,
        updated_at: new Date().toISOString(),
      })
      .eq('id', sessao.user.id)

    if (error) {
      setMensagem('Erro ao salvar perfil: ' + error.message)
      return
    }

    setMensagem('Seus dados foram atualizados com sucesso!')
  }

  async function finalizarPedido() {
    if (!sessao?.user?.id) {
      setMensagem('Entre na sua conta antes de finalizar o pedido.')
      setAba('conta')
      return
    }

    if (carrinho.length === 0) {
      setMensagem('Adicione produtos ao carrinho primeiro.')
      return
    }

    if (!nome || !telefone) {
      setMensagem('Complete seu nome e telefone no cadastro.')
      setAba('conta')
      return
    }

    if (entrega === 'Entrega' && !enderecoPedido.trim()) {
      setMensagem('Informe o endereço de entrega.')
      setAba('carrinho')
      return
    }

    setEnviando(true)
    setMensagem('Enviando seu pedido...')

    try {
      const itensPedido = carrinho.map((item) => ({
        produto: item.nome,
        tamanho: item.tamanho,
        adicionais: item.adicionais,
        quantidade: item.quantidade,
        preco_unitario: item.preco,
        subtotal: item.preco * item.quantidade,
      }))

      const { data, error } = await supabase
        .from('pedidos')
        .insert({
          cliente_id: sessao.user.id,
          cliente_nome: nome,
          cliente_telefone: telefone,
          tipo_entrega: entrega,
          endereco: entrega === 'Entrega' ? enderecoPedido : null,
          pagamento,
          observacao,
          itens: itensPedido,
          valor_total: total,
          status: 'Recebido',
        })
        .select()
        .single()

      if (error) throw error

      let mensagemWhatsApp =
        `Olá! Gostaria de confirmar meu pedido na Couto's Açaí.\n\n` +
        `Pedido: ${data.id}\n` +
        `Cliente: ${nome}\n` +
        `Telefone: ${telefone}\n` +
        `Tipo: ${entrega}\n`

      if (entrega === 'Entrega') {
        mensagemWhatsApp += `Endereço: ${enderecoPedido}\n`
      }

      mensagemWhatsApp += `Pagamento: ${pagamento}\n\nProdutos:\n`

      itensPedido.forEach((item) => {
        mensagemWhatsApp +=
          `- ${item.quantidade}x ${item.produto} (${item.tamanho})\n`

        if (item.adicionais.length > 0) {
          mensagemWhatsApp +=
            `  Adicionais: ${item.adicionais.join(', ')}\n`
        }

        mensagemWhatsApp +=
          `  Subtotal: ${dinheiro(item.subtotal)}\n`
      })

      mensagemWhatsApp += `\nTotal: ${dinheiro(total)}`

      if (observacao.trim()) {
        mensagemWhatsApp += `\nObservação: ${observacao}`
      }

      setCarrinho([])
      setObservacao('')
      setAba('pedidos')
      await carregarPedidos(sessao.user.id)
      setMensagem('Pedido registrado! Abrindo o WhatsApp...')

      window.location.href =
        `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagemWhatsApp)}`
    } catch (error) {
      setMensagem('Não foi possível finalizar o pedido: ' + error.message)
    } finally {
      setEnviando(false)
    }
  }

  if (window.location.pathname.startsWith('/admin')) {
    return <Admin />
  }

  if (carregando) {
    return (
      <main style={estilo.pagina}>
        <div style={estilo.painel}>
          Carregando a Couto's Açaí...
        </div>
      </main>
    )
  }

  return (
    <main className="app-shell" style={estilo.pagina}>
      <div className="container">
        <header className="glass brand-header" style={estilo.painel}>
          <div className="brand-heading">
            <span className="brand-crown">👑</span>
            <h1 className="neon-title">Couto's Açaí</h1>
            <p className="brand-slogan">Sabor que vicia!</p>
            <p className="muted">
              Seu açaí favorito, do nosso jeito até você!
            </p>
          </div>

          <div className="brand-banner">
            <img
              className="brand-banner-image"
              src="/banner-acai.png"
              alt="Couto's Açaí - Sabor que vicia!"
            />
          </div>

          <nav className="brand-nav">
            <button
              className="neon-button"
              style={estilo.botao}
              onClick={() => setAba('loja')}
            >
              Loja
            </button>

            <button
              style={estilo.secundario}
              onClick={() => setAba('carrinho')}
            >
              Carrinho ({carrinho.reduce((s, i) => s + i.quantidade, 0)})
            </button>

            <button
              style={estilo.secundario}
              onClick={() => setAba('pedidos')}
            >
              Meus pedidos
            </button>

            <button
              style={estilo.secundario}
              onClick={() => setAba('conta')}
            >
              Minha conta
            </button>
          </nav>
        </header>

        {mensagem && (
          <div
            className="glass"
            style={{
              ...estilo.painel,
              marginTop: 16,
              color: '#e9c8ff',
            }}
          >
            {mensagem}
          </div>
        )}

        {aba === 'loja' && (
          <section style={{ marginTop: 24 }}>
            <h2 className="section-title">Nossa loja</h2>
            <div className="category-list">
              {[
                { nome: 'Todos', emoji: '✨' },
                { nome: 'Açaí', emoji: '🍇' },
                { nome: 'Cremes', emoji: '🍨' },
                { nome: 'Combos', emoji: '🎁' },
                { nome: 'Bebidas', emoji: '🥤' }
              ].map((categoria) => (
                <button
                  key={categoria.nome}
                  className={`category-button ${categoriaSelecionada === categoria.nome ? 'active' : ''}`}
                  onClick={() => setCategoriaSelecionada(categoria.nome)}
                >
                  <span>{categoria.emoji}</span>
                  {categoria.nome}
                </button>
              ))}
            </div>


            {carregandoCatalogo ? (
              <p>Carregando produtos...</p>
            ) : produtos.length === 0 ? (
              <p className="muted">
                Ainda não temos produtos cadastrados.
              </p>
            ) : (
              <div className="product-grid">
                {produtosFiltrados.map((produto) => {
                  const tamanhosAtivos = (produto.tamanhos || [])
                    .filter(tamanho => tamanho.ativo !== false)

                  const menorPreco = tamanhosAtivos.length
                    ? Math.min(...tamanhosAtivos.map(t => Number(t.preco)))
                    : null

                  return (
                    <article className="product-card glass" key={produto.id}>
                      <div className="product-photo">
                        {produto.imagem_url ? (
                          <img
                            className="product-image"
                            src={produto.imagem_url}
                            alt={produto.nome}
                          />
                        ) : (
                          <div className="product-no-image">🍇</div>
                        )}
                      </div>

                      <div className="product-info">
                        <h3>{produto.nome}</h3>
                        <p className="muted product-description">
                          {produto.descricao}
                        </p>

                        <p className="product-price">
                          {menorPreco !== null
                            ? `A partir de ${dinheiro(menorPreco)}`
                            : 'Consulte opções'}
                        </p>

                        <button
                          className="product-add"
                          aria-label={`Escolher ${produto.nome}`}
                          onClick={() => abrirProduto(produto)}
                        >
                          +
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {aba === 'conta' && (
          <section className="glass" style={{ ...estilo.painel, marginTop: 24 }}>
            <h2 className="section-title">
              {sessao ? 'Minha conta' : modo ? 'Entrar' : 'Criar conta'}
            </h2>

            {!sessao ? (
              <form onSubmit={entrar}>
                {!modo && (
                  <>
                    <input
                      style={estilo.campo}
                      placeholder="Nome completo"
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      required
                    />

                    <input
                      style={estilo.campo}
                      placeholder="Telefone / WhatsApp"
                      value={telefone}
                      onChange={(e) => setTelefone(e.target.value)}
                      required
                    />

                    <input
                      style={estilo.campo}
                      placeholder="Endereço completo"
                      value={enderecoSalvo}
                      onChange={(e) => setEnderecoSalvo(e.target.value)}
                      required
                    />
                  </>
                )}

                <input
                  style={estilo.campo}
                  type="email"
                  placeholder="E-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <input
                  style={estilo.campo}
                  type="password"
                  placeholder="Senha"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />

                <button
                  type="submit"
                  style={estilo.botao}
                  disabled={enviando}
                >
                  {modo ? 'Entrar' : 'Criar minha conta'}
                </button>

                <button
                  type="button"
                  style={estilo.secundario}
                  onClick={() => setModo(!modo)}
                >
                  {modo
                    ? 'Ainda não tenho conta'
                    : 'Já tenho uma conta'}
                </button>
              </form>
            ) : (
              <form onSubmit={salvarPerfil}>
                <p className="muted">
                  E-mail da conta: {sessao.user.email}
                </p>

                <input
                  style={estilo.campo}
                  placeholder="Nome completo"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  required
                />

                <input
                  style={estilo.campo}
                  placeholder="Telefone / WhatsApp"
                  value={telefone}
                  onChange={(e) => setTelefone(e.target.value)}
                  required
                />

                <input
                  style={estilo.campo}
                  placeholder="Endereço salvo"
                  value={enderecoSalvo}
                  onChange={(e) => setEnderecoSalvo(e.target.value)}
                  required
                />

                <button type="submit" style={estilo.botao}>
                  Salvar meus dados
                </button>
              </form>
            )}
          </section>
        )}

        {aba === 'carrinho' && (
          <section className="glass" style={{ ...estilo.painel, marginTop: 24 }}>
            <h2 className="section-title">Meu carrinho</h2>

            {carrinho.length === 0 ? (
              <p className="muted">Seu carrinho está vazio.</p>
            ) : (
              <>
                {carrinho.map((item, indice) => (
                  <div
                    key={indice}
                    style={{
                      padding: 12,
                      marginBottom: 12,
                      borderBottom: '1px solid #51356f',
                    }}
                  >
                    <h3>{item.nome}</h3>
                    <p className="muted">
                      Tamanho: {item.tamanho}
                    </p>

                    {item.adicionais.length > 0 && (
                      <p className="muted">
                        Adicionais: {item.adicionais.join(', ')}
                      </p>
                    )}

                    <p>
                      Quantidade: {item.quantidade}
                    </p>

                    <strong>
                      {dinheiro(item.preco * item.quantidade)}
                    </strong>

                    <button
                      style={estilo.secundario}
                      onClick={() => removerCarrinho(indice)}
                    >
                      Remover
                    </button>
                  </div>
                ))}

                <h2>Total: {dinheiro(total)}</h2>

                <hr className="neon-divider" />

                <h3>Como deseja receber?</h3>

                <select
                  style={estilo.campo}
                  value={entrega}
                  onChange={(e) => setEntrega(e.target.value)}
                >
                  <option value="Entrega">Entrega</option>
                  <option value="Retirada">Retirada no local</option>
                </select>

                {entrega === 'Entrega' && (
                  <input
                    style={estilo.campo}
                    placeholder="Endereço para este pedido"
                    value={enderecoPedido}
                    onChange={(e) => setEnderecoPedido(e.target.value)}
                    required
                  />
                )}

                <h3>Forma de pagamento</h3>

                <select
                  style={estilo.campo}
                  value={pagamento}
                  onChange={(e) => setPagamento(e.target.value)}
                >
                  <option value="Pix">Pix</option>
                  <option value="Dinheiro">Dinheiro</option>
                  <option value="Cartão">Cartão</option>
                </select>

                <textarea
                  style={{
                    ...estilo.campo,
                    minHeight: 90,
                  }}
                  placeholder="Observações do pedido (opcional)"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                />

                <button
                  style={estilo.botao}
                  onClick={finalizarPedido}
                  disabled={enviando}
                >
                  {enviando ? 'Finalizando...' : 'Finalizar pedido'}
                </button>
              </>
            )}
          </section>
        )}

        {aba === 'pedidos' && (
          <section className="glass" style={{ ...estilo.painel, marginTop: 24 }}>
            <h2 className="section-title">Meus pedidos</h2>

            {!sessao ? (
              <p>Entre na sua conta para consultar seus pedidos.</p>
            ) : carregandoPedidos ? (
              <p>Carregando seus pedidos...</p>
            ) : pedidos.length === 0 ? (
              <p className="muted">
                Você ainda não fez nenhum pedido.
              </p>
            ) : (
              pedidos.map((pedido) => (
                <article
                  key={pedido.id}
                  style={{
                    padding: 14,
                    marginBottom: 14,
                    border: '1px solid #51356f',
                    borderRadius: 12,
                  }}
                >
                  <h3>Pedido #{pedido.id.slice(0, 8)}</h3>

                  <p>
                    Status: <strong>{pedido.status || 'Recebido'}</strong>
                  </p>

                  <p>
                    Data:{' '}
                    {pedido.criado_em
                      ? new Date(pedido.criado_em).toLocaleString('pt-BR')
                      : 'Não informada'}
                  </p>

                  <p>
                    Tipo: {pedido.tipo_entrega}
                  </p>

                  <p>
                    Pagamento: {pedido.pagamento}
                  </p>

                  {pedido.endereco && (
                    <p>Endereço: {pedido.endereco}</p>
                  )}

                  <h4>Produtos</h4>

                  {(pedido.itens || []).map((item, indice) => (
                    <p key={indice}>
                      {item.quantidade}x {item.produto} ({item.tamanho})
                      {' — '}
                      {dinheiro(item.subtotal || 0)}
                    </p>
                  ))}

                  <strong>
                    Total: {dinheiro(pedido.valor_total)}
                  </strong>
                </article>
              ))
            )}
          </section>
        )}


        {aba === 'configuracoes' && (
          <section className="settings-page glass">
            <div className="settings-heading">
              <span>⚙️</span>
              <div>
                <h2>Configurações</h2>
                <p>Personalize seu aplicativo.</p>
              </div>
            </div>

            <div className="settings-option">
              <span className="settings-icon">🔔</span>
              <div className="settings-option-text">
                <strong>Notificações</strong>
                <small>Ativar ou desativar esta preferência</small>
              </div>
              <button
                className={notificacoes ? 'settings-switch on' : 'settings-switch'}
                role="switch"
                aria-checked={notificacoes}
                onClick={() => setNotificacoes(!notificacoes)}
              >
                <span />
              </button>
            </div>

            <div className="settings-option">
              <span className="settings-icon">{tema === 'escuro' ? '🌙' : '☀️'}</span>
              <div className="settings-option-text">
                <strong>Tema do aplicativo</strong>
                <small>{tema === 'escuro' ? 'Tema escuro ativado' : 'Tema claro ativado'}</small>
              </div>
              <button
                className={tema === 'claro' ? 'settings-switch on' : 'settings-switch'}
                role="switch"
                aria-checked={tema === 'claro'}
                onClick={() => setTema(tema === 'escuro' ? 'claro' : 'escuro')}
              >
                <span />
              </button>
            </div>

            {sessao?.user?.app_metadata?.role === 'admin' && (
              <button className="settings-action" onClick={() => { window.location.href = '/admin' }}>
                <span>🛡️</span>
                <span>
                  <strong>Acesso ao Administrador</strong>
                  <small>Abrir painel administrativo</small>
                </span>
                <span>›</span>
              </button>
            )}

            {sessao ? (
              <button className="settings-action logout-action" onClick={sair}>
                <span>🚪</span>
                <span>
                  <strong>Sair da conta</strong>
                  <small>Encerrar sua sessão</small>
                </span>
                <span>›</span>
              </button>
            ) : (
              <button className="settings-action" onClick={() => setAba('conta')}>
                <span>👤</span>
                <span>
                  <strong>Entrar na minha conta</strong>
                  <small>Faça login para acessar sua conta</small>
                </span>
                <span>›</span>
              </button>
            )}
          </section>
        )}

        {produtoAtual && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(0,0,0,0.85)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: 16,
              zIndex: 1000,
              overflowY: 'auto',
            }}
          >
            <div
              className="glass"
              style={{
                ...estilo.painel,
                width: '100%',
                maxWidth: 480,
                maxHeight: '90vh',
                overflowY: 'auto',
              }}
            >
              <h2>{produtoAtual.nome}</h2>

              <p className="muted">
                Escolha o tamanho:
              </p>

              {(produtoAtual.tamanhos || [])
                .filter((tamanho) => tamanho.ativo !== false)
                .map((tamanho) => (
                  <label
                    key={tamanho.id}
                    style={{
                      display: 'block',
                      padding: 10,
                      marginBottom: 8,
                      border: '1px solid #70439b',
                      borderRadius: 10,
                    }}
                  >
                    <input
                      type="radio"
                      name="tamanho"
                      checked={tamanhoAtual?.id === tamanho.id}
                      onChange={() => setTamanhoAtual(tamanho)}
                    />

                    {' '}
                    {tamanho.nome} — {tamanho.volume_ml} ml
                    {' — '}
                    {dinheiro(tamanho.preco)}
                  </label>
                ))}

              <h3>Adicionais</h3>

              {adicionais
                .filter((extra) => extra.ativo !== false)
                .map((extra) => (
                  <label
                    key={extra.id}
                    style={{
                      display: 'block',
                      padding: 8,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={extras.some((item) => item.id === extra.id)}
                      onChange={() => alternarExtra(extra)}
                    />

                    {' '}
                    {extra.nome} (+{dinheiro(extra.preco)})
                  </label>
                ))}

              <h3>Quantidade</h3>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 16,
                  marginBottom: 16,
                }}
              >
                <button
                  style={estilo.secundario}
                  onClick={() => setQuantidade(Math.max(1, quantidade - 1))}
                >
                  -
                </button>

                <strong>{quantidade}</strong>

                <button
                  style={estilo.secundario}
                  onClick={() => setQuantidade(quantidade + 1)}
                >
                  +
                </button>
              </div>

              <button
                style={estilo.botao}
                onClick={adicionarCarrinho}
                disabled={!tamanhoAtual}
              >
                Adicionar ao carrinho
              </button>

              <button
                style={estilo.secundario}
                onClick={() => setProdutoAtual(null)}
              >
                Fechar
              </button>
            </div>
          </div>
        )}

        <footer
          style={{
            textAlign: 'center',
            padding: 30,
            marginTop: 30,
            color: '#bda7d1',
          }}
        >
          <p>Couto's Açaí</p>
          <p>Pedidos pelo WhatsApp: (21) 96951-4122</p>
          <p>© {new Date().getFullYear()} Couto's Açaí</p>
        </footer>
        <nav className="bottom-navigation" aria-label="Navegação principal">
          <button
            className={aba === 'loja' ? 'bottom-nav-item active' : 'bottom-nav-item'}
            onClick={() => {
              setAba('loja')
              setCategoriaSelecionada('Todos')
            }}
          >
            <span>⌂</span>
            <small>Início</small>
          </button>

          <button
            className={aba === 'loja' ? 'bottom-nav-item active' : 'bottom-nav-item'}
            onClick={() => setAba('loja')}
          >
            <span>☷</span>
            <small>Cardápio</small>
          </button>

          <button
            className={aba === 'pedidos' ? 'bottom-nav-item active' : 'bottom-nav-item'}
            onClick={() => setAba('pedidos')}
          >
            <span>▤</span>
            <small>Pedidos</small>
          </button>

          <button
            className={aba === 'conta' ? 'bottom-nav-item active' : 'bottom-nav-item'}
            onClick={() => setAba('conta')}
          >
            <span>♙</span>
            <small>Perfil</small>
          </button>

          <button
            className={aba === 'configuracoes' ? 'bottom-nav-item active' : 'bottom-nav-item'}
            onClick={() => setAba('configuracoes')}
          >
            <span>⚙</span>
            <small>Configurações</small>
          </button>

</nav>

      </div>
    </main>
  )
}

export default Loja

