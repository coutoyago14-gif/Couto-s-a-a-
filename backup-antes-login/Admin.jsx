import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'

const roxo = '#9333ea'

export default function Admin() {
  const [sessao, setSessao] = useState(null)
  const [autorizado, setAutorizado] = useState(false)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [novoEmail, setNovoEmail] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [pedidos, setPedidos] = useState([])
  const [produtos, setProdutos] = useState([])
  const [adicionais, setAdicionais] = useState([])
  const [mensagem, setMensagem] = useState('Verificando acesso...')
  const [carregando, setCarregando] = useState(false)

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
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
    })

    const { data } = supabase.auth.onAuthStateChange(
      (_evento, session) => setSessao(session)
    )

    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    async function verificar() {
      setAutorizado(false)

      if (!sessao) {
        setMensagem('Faça login para acessar o painel.')
        return
      }

      if (sessao.user.app_metadata?.role !== 'admin') {
        setMensagem('Acesso não autorizado.')
        return
      }

      setAutorizado(true)
      setNovoEmail(sessao.user.email || '')
      await carregarPedidos()
      await carregarCatalogo()
    }

    verificar()
  }, [sessao])

  async function carregarPedidos() {
    const { data, error } = await supabase
      .from('pedidos')
      .select('*')
      .order('criado_em', { ascending: false })

    if (error) {
      setMensagem('Erro nos pedidos: ' + error.message)
    } else {
      setPedidos(data || [])
    }
  }

  async function carregarCatalogo() {
    const { data, error } = await supabase
      .from('produtos')
      .select('*, tamanhos(*)')
      .order('criado_em', { ascending: false })

    if (error) {
      setMensagem('Erro nos produtos: ' + error.message)
      return
    }

    const { data: extras, error: erroExtras } = await supabase
      .from('adicionais')
      .select('*')
      .order('nome')

    if (erroExtras) {
      setMensagem('Erro nos adicionais: ' + erroExtras.message)
      return
    }

    setProdutos(data || [])
    setAdicionais(extras || [])
    setMensagem('')
  }

  async function atualizarTudo() {
    setCarregando(true)
    await carregarPedidos()
    await carregarCatalogo()
    setCarregando(false)
  }

  async function entrar(e) {
    e.preventDefault()
    setCarregando(true)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha
    })

    if (error) setMensagem('Erro no login: ' + error.message)
    setCarregando(false)
  }

  async function sair() {
    await supabase.auth.signOut()
    setPedidos([])
    setProdutos([])
    setAdicionais([])
    setAutorizado(false)
    setMensagem('Você saiu do painel.')
  }

  async function atualizarStatus(id, status) {
    const { error } = await supabase
      .from('pedidos')
      .update({ status })
      .eq('id', id)

    if (error) {
      alert('Erro ao atualizar: ' + error.message)
    } else {
      setPedidos(lista =>
        lista.map(p => p.id === id ? { ...p, status } : p)
      )
    }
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
      imagem_url: imagem.trim() || null
    }

    const resultado = editando
      ? await supabase.from('produtos').update(dados).eq('id', editando)
      : await supabase.from('produtos').insert({ ...dados, ativo: true })

    if (resultado.error) {
      alert('Erro ao salvar: ' + resultado.error.message)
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

    const { error } = await supabase.from('tamanhos').insert({
      produto_id: produtoId,
      nome: tamanhoNome.trim(),
      volume_ml: Number(volume),
      preco: Number(preco),
      ativo: true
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

    if (
      !novoNome.trim() ||
      Number(novoVolume) <= 0 ||
      novoPreco.trim() === '' ||
      Number(novoPreco) < 0
    ) {
      alert('Confira os dados informados.')
      return
    }

    const { error } = await supabase
      .from('tamanhos')
      .update({
        nome: novoNome.trim(),
        volume_ml: Number(novoVolume),
        preco: Number(novoPreco)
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

    const { error } = await supabase
      .from('adicionais')
      .insert({
        nome: extraNome.trim(),
        preco: Number(extraPreco),
        ativo: true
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

    if (
      !novoNome.trim() ||
      novoPreco.trim() === '' ||
      Number(novoPreco) < 0
    ) {
      alert('Confira os dados informados.')
      return
    }

    const { error } = await supabase
      .from('adicionais')
      .update({
        nome: novoNome.trim(),
        preco: Number(novoPreco)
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

    if (novoEmail && novoEmail !== sessao.user.email) {
      alteracoes.email = novoEmail
    }

    if (novaSenha.trim()) {
      alteracoes.password = novaSenha
    }

    if (!Object.keys(alteracoes).length) {
      alert('Informe um novo e-mail ou uma nova senha.')
      return
    }

    const { error } = await supabase.auth.updateUser(alteracoes)

    if (error) {
      alert('Erro ao atualizar conta: ' + error.message)
    } else {
      alert('Alteração solicitada! Verifique seu e-mail caso seja solicitada confirmação.')
      setNovaSenha('')
    }
  }

  function dinheiro(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    })
  }

  function telefoneWhatsApp(numero) {
    return String(numero || '').replace(/\D/g, '')
  }

  function mostrarItens(itens) {
    if (!Array.isArray(itens)) return null

    return itens.map((item, i) => (
      <div key={i} style={{
        padding: 10,
        borderBottom: '1px solid #eee'
      }}>
        <strong>{item.nome || 'Produto'}</strong>
        <p>Quantidade: {item.quantidade || 1}</p>
        <p>Tamanho: {item.tamanho || 'Não informado'}</p>

        {item.adicionais?.length > 0 && (
          <p>
            Adicionais: {item.adicionais.map(a =>
              typeof a === 'string' ? a : a.nome
            ).join(', ')}
          </p>
        )}

        <p>Subtotal: {dinheiro(item.subtotal)}</p>
      </div>
    ))
  }

  const estiloInput = {
    width: '100%',
    padding: 12,
    margin: '7px 0 15px',
    border: '1px solid #ddd',
    borderRadius: 8,
    boxSizing: 'border-box',
    fontSize: 16
  }

  const botao = {
    background: roxo,
    color: 'white',
    padding: '12px 18px',
    border: 0,
    borderRadius: 8,
    cursor: 'pointer',
    fontWeight: 'bold'
  }

  const secao = {
    background: '#fff',
    border: '1px solid #ddd',
    borderRadius: 14,
    padding: 18,
    marginTop: 22
  }


  if (!autorizado) {
    return (
      <main style={{
        maxWidth: 420,
        margin: '50px auto',
        padding: 22,
        fontFamily: 'Arial',
        color: '#333'
      }}>
        <h1 style={{ color: roxo }}>Couto's Açaí 💜</h1>
        <h2>Painel administrativo</h2>

        {sessao ? (
          <>
            <p>{mensagem}</p>
            <button style={botao} onClick={sair}>
              Sair da conta
            </button>
          </>
        ) : (
          <form onSubmit={entrar}>
            <label>E-mail do administrador</label>
            <input
              style={estiloInput}
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label>Senha</label>
            <input
              style={estiloInput}
              type="password"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              required
            />

            <button style={botao} disabled={carregando}>
              {carregando ? 'Entrando...' : 'Entrar'}
            </button>
          </form>
        )}

        <p>{mensagem}</p>
      </main>
    )
  }

  const pendentes = pedidos.filter(p =>
    ['Pendente', 'recebido'].includes(p.status)
  ).length

  return (
    <main style={{
      maxWidth: 950,
      margin: 'auto',
      padding: 18,
      fontFamily: 'Arial',
      color: '#333'
    }}>
      <header style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12
      }}>
        <div>
          <h1 style={{ color: roxo }}>Couto's Açaí 💜</h1>
          <p>Painel administrativo</p>
        </div>

        <button style={botao} onClick={sair}>Sair</button>
      </header>

      <button
        style={botao}
        onClick={atualizarTudo}
        disabled={carregando}
      >
        {carregando ? 'Atualizando...' : '🔄 Atualizar painel'}
      </button>

      {mensagem && <p>{mensagem}</p>}

      <section style={{
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap',
        margin: '20px 0'
      }}>
        <div style={{
          flex: 1,
          minWidth: 130,
          padding: 18,
          background: '#f3e8ff',
          borderRadius: 12
        }}>
          <h2>{pedidos.length}</h2>
          <p>Total de pedidos</p>
        </div>

        <div style={{
          flex: 1,
          minWidth: 130,
          padding: 18,
          background: '#fef3c7',
          borderRadius: 12
        }}>
          <h2>{pendentes}</h2>
          <p>Pedidos pendentes</p>
        </div>

        <div style={{
          flex: 1,
          minWidth: 130,
          padding: 18,
          background: '#dcfce7',
          borderRadius: 12
        }}>
          <h2>
            {dinheiro(pedidos.reduce(
              (total, p) => total + Number(p.valor_total || 0), 0
            ))}
          </h2>
          <p>Valor dos pedidos</p>
        </div>
      </section>

      <section style={secao}>
        <h2>🛍️ Gerenciar produtos</h2>
        <p>Cadastre, edite e controle os produtos da loja.</p>

        <h3>{editando ? '✏️ Editar produto' : '➕ Novo produto'}</h3>

        <form onSubmit={salvarProduto}>
          <label>Nome do produto</label>
          <input
            style={estiloInput}
            value={nome}
            onChange={e => setNome(e.target.value)}
            placeholder="Ex.: Açaí tradicional"
            required
          />

          <label>Descrição</label>
          <textarea
            style={estiloInput}
            value={descricao}
            onChange={e => setDescricao(e.target.value)}
            placeholder="Descrição do produto"
          />

          <label>Categoria</label>
          <input
            style={estiloInput}
            value={categoria}
            onChange={e => setCategoria(e.target.value)}
            placeholder="Ex.: Açaí"
          />

          <label>URL da imagem (opcional)</label>
          <input
            style={estiloInput}
            value={imagem}
            onChange={e => setImagem(e.target.value)}
            placeholder="https://..."
          />

          <button style={botao} type="submit">
            {editando ? 'Salvar alterações' : 'Cadastrar produto'}
          </button>

          {editando && (
            <button
              type="button"
              style={{ ...botao, background: '#666', marginLeft: 8 }}
              onClick={limparProduto}
            >
              Cancelar
            </button>
          )}
        </form>

        <h3>📋 Produtos cadastrados</h3>

        {produtos.length === 0 && <p>Nenhum produto cadastrado.</p>}

        {produtos.map(p => (
          <article key={p.id} style={{
            border: '1px solid #ddd',
            borderRadius: 12,
            padding: 14,
            marginTop: 14,
            background: p.ativo ? '#fff' : '#f3f3f3'
          }}>
            <h3>{p.nome}</h3>
            <p>{p.descricao}</p>
            <p>Categoria: {p.categoria || 'Não informada'}</p>
            <p>Situação: <strong>{p.ativo ? 'Ativo' : 'Desativado'}</strong></p>

            <button style={botao} onClick={() => editarProduto(p)}>
              ✏️ Editar produto
            </button>

            <button
              style={{
                ...botao,
                background: p.ativo ? '#b45309' : '#15803d',
                marginLeft: 8
              }}
              onClick={() => ativarProduto(p)}
            >
              {p.ativo ? 'Desativar' : 'Ativar'}
            </button>

            <h4>📏 Tamanhos e preços</h4>

            {(!p.tamanhos || p.tamanhos.length === 0) && (
              <p style={{ color: '#777' }}>
                Nenhum tamanho cadastrado para este produto.
              </p>
            )}

            <button
              type="button"
              style={{ ...botao, marginBottom: 12 }}
              onClick={() => {
                setProdutoId(p.id)
                document.getElementById('form-tamanho')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center'
                })
              }}
            >
              ➕ Adicionar tamanho e preço
            </button>

            {(p.tamanhos || []).map(t => (
              <div key={t.id} style={{
                padding: 10,
                borderTop: '1px solid #eee'
              }}>
                <strong>{t.nome}</strong>
                {' — '}{t.volume_ml} ml
                {' — '}{dinheiro(t.preco)}

                <div style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 8,
                  marginTop: 8
                }}>
                  <button
                    style={botao}
                    onClick={() => editarTamanho(t)}
                  >
                    Editar preço/tamanho
                  </button>

                  <button
                    style={{ ...botao, background: '#b91c1c' }}
                    onClick={() => removerTamanho(t)}
                  >
                    Remover tamanho
                  </button>
                </div>
              </div>
            ))}
          </article>
        ))}
      </section>

      <section style={secao}>
        <h2>📏 Adicionar tamanho e preço</h2>

        <form id="form-tamanho" onSubmit={adicionarTamanho}>
          <label>Produto</label>
          <select
            style={estiloInput}
            value={produtoId}
            onChange={e => setProdutoId(e.target.value)}
            required
          >
            <option value="">Selecione um produto</option>
            {produtos.filter(p => p.ativo).map(p => (
              <option key={p.id} value={p.id}>{p.nome}</option>
            ))}
          </select>

          <label>Nome do tamanho</label>
          <input
            style={estiloInput}
            value={tamanhoNome}
            onChange={e => setTamanhoNome(e.target.value)}
            placeholder="Ex.: Médio"
            required
          />

          <label>Volume em ml</label>
          <input
            style={estiloInput}
            type="number"
            min="1"
            value={volume}
            onChange={e => setVolume(e.target.value)}
            required
          />

          <label>Preço em reais</label>
          <input
            style={estiloInput}
            type="number"
            min="0"
            step="0.01"
            value={preco}
            onChange={e => setPreco(e.target.value)}
            required
          />

          <button style={botao} type="submit">
            Adicionar tamanho
          </button>
        </form>
      </section>

      <section style={secao}>
        <h2>🍓 Gerenciar adicionais</h2>

        <form onSubmit={adicionarAdicional}>
          <label>Nome do adicional</label>
          <input
            style={estiloInput}
            value={extraNome}
            onChange={e => setExtraNome(e.target.value)}
            placeholder="Ex.: Leite em pó"
            required
          />

          <label>Preço em reais</label>
          <input
            style={estiloInput}
            type="number"
            min="0"
            step="0.01"
            value={extraPreco}
            onChange={e => setExtraPreco(e.target.value)}
            required
          />

          <button style={botao} type="submit">
            Cadastrar adicional
          </button>
        </form>

        <h3>Adicionais cadastrados</h3>

        {adicionais.map(item => (
          <div key={item.id} style={{
            borderTop: '1px solid #ddd',
            padding: 12,
            background: item.ativo ? '#fff' : '#f3f3f3'
          }}>
            <strong>{item.nome}</strong>
            {' — '}{dinheiro(item.preco)}
            {' — '}{item.ativo ? 'Ativo' : 'Desativado'}

            <div style={{
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
              marginTop: 8
            }}>
              <button
                style={botao}
                onClick={() => editarAdicional(item)}
              >
                ✏️ Editar
              </button>

              <button
                style={{
                  ...botao,
                  background: item.ativo ? '#b45309' : '#15803d'
                }}
                onClick={() => ativarAdicional(item)}
              >
                {item.ativo ? 'Desativar' : 'Ativar'}
              </button>
            </div>
          </div>
        ))}
      </section>

      <section style={secao}>
        <h2>📦 Pedidos recebidos</h2>

        {pedidos.length === 0 && <p>Nenhum pedido encontrado.</p>}

        {pedidos.map(p => (
          <article key={p.id} style={{
            border: '1px solid #ddd',
            borderRadius: 14,
            padding: 18,
            marginTop: 18,
            background: '#fff'
          }}>
            <h3 style={{ color: roxo }}>
              Pedido #{String(p.id).slice(0, 8)}
            </h3>

            <p><strong>Cliente:</strong> {p.cliente_nome}</p>
            <p><strong>Telefone:</strong> {p.cliente_telefone || 'Não informado'}</p>
            <p><strong>Entrega:</strong> {p.tipo_entrega || 'Não informado'}</p>
            <p><strong>Endereço:</strong> {p.endereco || 'Não informado'}</p>
            <p><strong>Pagamento:</strong> {p.pagamento || 'A combinar'}</p>
            <p><strong>Observação:</strong> {p.observacao || 'Nenhuma'}</p>

            <div style={{
              background: '#f9f5fc',
              padding: 12,
              borderRadius: 10
            }}>
              <strong>🛒 Produtos:</strong>
              {mostrarItens(p.itens)}
            </div>

            <h2 style={{ color: '#16a34a' }}>
              Total: {dinheiro(p.valor_total)}
            </h2>

            <p>
              <strong>Recebido em:</strong>{' '}
              {p.criado_em
                ? new Date(p.criado_em).toLocaleString('pt-BR')
                : 'Não informado'}
            </p>

            <label><strong>Status do pedido:</strong></label>
            <select
              value={p.status || 'Pendente'}
              onChange={e => atualizarStatus(p.id, e.target.value)}
              style={estiloInput}
            >
              <option value="recebido">Recebido</option>
              <option value="Pendente">Pendente</option>
              <option value="Em preparo">Em preparo</option>
              <option value="Saiu para entrega">Saiu para entrega</option>
              <option value="Concluído">Concluído</option>
              <option value="Cancelado">Cancelado</option>
            </select>

            {p.cliente_telefone && (
              <a
                href={`https://wa.me/${telefoneWhatsApp(p.cliente_telefone)}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: 'block',
                  textAlign: 'center',
                  background: '#16a34a',
                  color: 'white',
                  padding: 13,
                  borderRadius: 9,
                  textDecoration: 'none',
                  fontWeight: 'bold'
                }}
              >
                📲 Conversar com cliente no WhatsApp
              </a>
            )}
          </article>
        ))}
      </section>

      <section style={secao}>
        <h2>⚙️ Configurações da conta</h2>
        <p>Altere o e-mail ou a senha do administrador.</p>

        <form onSubmit={atualizarConta}>
          <label>Novo e-mail</label>
          <input
            style={estiloInput}
            type="email"
            value={novoEmail}
            onChange={e => setNovoEmail(e.target.value)}
            required
          />

          <label>Nova senha (deixe em branco para não alterar)</label>
          <input
            style={estiloInput}
            type="password"
            value={novaSenha}
            onChange={e => setNovaSenha(e.target.value)}
            placeholder="Digite a nova senha"
            minLength={6}
          />

          <button style={botao} disabled={carregando}>
            Salvar alterações
          </button>
        </form>
      </section>
    </main>
  )
}
