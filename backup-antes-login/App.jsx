import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import Admin from './Admin'

const WHATSAPP = '5521969514122'

function Loja() {
  const [produtos, setProdutos] = useState([])
  const [adicionais, setAdicionais] = useState([])
  const [tamanhos, setTamanhos] = useState({})
  const [extras, setExtras] = useState({})
  const [quantidades, setQuantidades] = useState({})
  const [carrinho, setCarrinho] = useState([])
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [endereco, setEndereco] = useState('')
  const [observacao, setObservacao] = useState('')
  const [tipoEntrega, setTipoEntrega] = useState('Entrega')
  const [pagamento, setPagamento] = useState('Pix')
  const [status, setStatus] = useState('Carregando loja...')
  const [enviando, setEnviando] = useState(false)
  const [linkWhatsApp, setLinkWhatsApp] = useState('')

  useEffect(() => {
    async function carregarLoja() {
      const { data, error } = await supabase
        .from('produtos')
        .select('id, nome, descricao, categoria, tamanhos(id, nome, volume_ml, preco)')
        .eq('ativo', true)

      if (error) {
        setStatus('Erro ao carregar produtos: ' + error.message)
        return
      }

      const { data: listaExtras, error: erroExtras } = await supabase
        .from('adicionais')
        .select('*')
        .eq('ativo', true)

      if (erroExtras) {
        setStatus('Erro ao carregar adicionais: ' + erroExtras.message)
        return
      }

      setProdutos(data || [])
      setAdicionais(listaExtras || [])
      setStatus('Bem-vindo à nossa loja! 💜')
    }

    carregarLoja()
  }, [])

  function selecionarExtra(produtoId, extraId) {
    setExtras(anterior => {
      const atuais = anterior[produtoId] || []
      const id = String(extraId)

      return {
        ...anterior,
        [produtoId]: atuais.includes(id)
          ? atuais.filter(item => item !== id)
          : [...atuais, id]
      }
    })
  }

  function calcularPreco(produto) {
    const tamanhoId = tamanhos[produto.id]

    const tamanho = produto.tamanhos?.find(
      item => String(item.id) === String(tamanhoId)
    )

    const selecionados = extras[produto.id] || []

    const precoExtras = adicionais
      .filter(item => selecionados.includes(String(item.id)))
      .reduce((total, item) => total + Number(item.preco), 0)

    return Number(tamanho?.preco || 0) + precoExtras
  }

  function adicionarCarrinho(produto) {
    const tamanho = produto.tamanhos?.find(
      item => String(item.id) === String(tamanhos[produto.id])
    )

    if (!tamanho) {
      alert('Escolha um tamanho primeiro!')
      return
    }

    const quantidade = Math.max(
      1,
      Number(quantidades[produto.id] || 1)
    )

    const selecionados = extras[produto.id] || []

    const listaExtras = adicionais
      .filter(item => selecionados.includes(String(item.id)))
      .map(item => ({
        id: item.id,
        nome: item.nome,
        preco: Number(item.preco)
      }))

    const precoUnitario = calcularPreco(produto)

    const itemCarrinho = {
      chave: `${Date.now()}-${Math.random()}`,
      produto_id: produto.id,
      nome: produto.nome,
      tamanho: tamanho.nome,
      volume_ml: tamanho.volume_ml,
      adicionais: listaExtras,
      quantidade,
      preco_unitario: precoUnitario,
      subtotal: precoUnitario * quantidade
    }

    setCarrinho(anterior => [...anterior, itemCarrinho])
    setLinkWhatsApp('')
    setStatus('Produto adicionado ao carrinho! 💜')
  }

  function removerCarrinho(chave) {
    setCarrinho(anterior =>
      anterior.filter(item => item.chave !== chave)
    )
    setLinkWhatsApp('')
  }

  const total = carrinho.reduce(
    (soma, item) => soma + item.subtotal,
    0
  )

  async function enviarPedido(e) {
    e.preventDefault()

    if (carrinho.length === 0) {
      alert('Adicione produtos ao carrinho.')
      return
    }

    if (!nome.trim() || !telefone.trim()) {
      alert('Preencha seu nome e telefone.')
      return
    }

    if (tipoEntrega === 'Entrega' && !endereco.trim()) {
      alert('Informe o endereço de entrega.')
      return
    }

    if (!pagamento) {
      alert('Escolha uma forma de pagamento.')
      return
    }

    setEnviando(true)
    setLinkWhatsApp('')
    setStatus('Registrando seu pedido...')

    try {
      const itensPedido = carrinho.map(item => ({
        produto_id: item.produto_id,
        nome: item.nome,
        tamanho: item.tamanho,
        volume_ml: item.volume_ml,
        adicionais: item.adicionais,
        quantidade: item.quantidade,
        preco_unitario: item.preco_unitario,
        subtotal: item.subtotal
      }))

      const { error } = await supabase
        .from('pedidos')
        .insert({
          cliente_nome: nome.trim(),
          cliente_telefone: telefone.trim(),
          tipo_entrega: tipoEntrega,
          endereco: tipoEntrega === 'Entrega' ? endereco.trim() : null,
          pagamento: pagamento,
          observacao: observacao.trim(),
          itens: itensPedido,
          valor_total: total,
          status: 'Pendente'
        })

      if (error) {
        setStatus('Erro ao registrar pedido: ' + error.message)
        return
      }

      let mensagem = `💜 *NOVO PEDIDO - COUTO'S AÇAÍ*\n\n`
      mensagem += `👤 Cliente: ${nome}\n`
      mensagem += `📱 Telefone: ${telefone}\n`
      mensagem += `📦 Tipo: ${tipoEntrega}\n`

      if (tipoEntrega === 'Entrega') {
        mensagem += `📍 Endereço: ${endereco}\n`
      }

      mensagem += `💳 Pagamento: ${pagamento}\n\n`
      mensagem += `🛒 *PRODUTOS:*\n`

      itensPedido.forEach((item, indice) => {
        mensagem += `\n${indice + 1}. ${item.nome}\n`
        mensagem += `Tamanho: ${item.tamanho}\n`
        mensagem += `Quantidade: ${item.quantidade}\n`

        if (item.adicionais?.length > 0) {
          mensagem += `Adicionais: ${item.adicionais.map(extra => extra.nome).join(', ')}\n`
        }

        mensagem += `Subtotal: R$ ${item.subtotal.toFixed(2)}\n`
      })

      mensagem += `\n💰 *TOTAL: R$ ${total.toFixed(2)}*\n`

      if (observacao.trim()) {
        mensagem += `\n📝 Observação: ${observacao}\n`
      }

      mensagem += '\nPedido registrado no site!'

      const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(mensagem)}`

      setLinkWhatsApp(url)
      setStatus('Pedido registrado com sucesso! Agora abra o WhatsApp abaixo.')
      setCarrinho([])
    } catch (erro) {
      setStatus('Erro ao registrar pedido: ' + erro.message)
    } finally {
      setEnviando(false)
    }
  }

  const campo = {
    width: '100%',
    padding: 14,
    borderRadius: 10,
    border: '1px solid #704a83',
    background: '#170d20',
    color: 'white',
    boxSizing: 'border-box',
    fontSize: 16,
    marginBottom: 12
  }

  return (
    <main style={{
      background: '#170d20',
      color: 'white',
      minHeight: '100vh',
      padding: 18,
      fontFamily: 'Arial'
    }}>
      <header style={{
        textAlign: 'center',
        padding: 20
      }}>
        <h1 style={{ color: '#c084fc', fontSize: 32 }}>
          Couto's Açaí 💜
        </h1>

        <p>Monte seu açaí do seu jeito!</p>

        <a
          href="/admin"
          style={{
            display: 'inline-block',
            padding: '12px 22px',
            background: '#704a83',
            color: 'white',
            textDecoration: 'none',
            borderRadius: 10,
            fontWeight: 'bold',
            marginTop: 10
          }}
        >
          🔐 Área ADM
        </a>
      </header>

      <p>{status}</p>

      <h2>Nossos produtos</h2>

      {produtos.length === 0 && (
        <p>Nenhum produto disponível no momento.</p>
      )}

      {produtos.map(produto => (
        <section key={produto.id} style={{
          background: '#2b1938',
          padding: 18,
          borderRadius: 16,
          marginBottom: 20
        }}>
          <h2>{produto.nome}</h2>
          <p>{produto.descricao}</p>

          <h3>1. Escolha o tamanho</h3>

          <select
            value={tamanhos[produto.id] || ''}
            onChange={e => setTamanhos({
              ...tamanhos,
              [produto.id]: e.target.value
            })}
            style={campo}
          >
            <option value="">Selecione um tamanho</option>

            {produto.tamanhos?.map(tamanho => (
              <option key={tamanho.id} value={tamanho.id}>
                {tamanho.nome}
                {tamanho.volume_ml ? ` (${tamanho.volume_ml} ml)` : ''}
                {' - R$ '}
                {Number(tamanho.preco).toFixed(2)}
              </option>
            ))}
          </select>

          <h3>2. Escolha seus adicionais</h3>

          {adicionais.map(item => (
            <label key={item.id} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: 10,
              borderBottom: '1px solid #51345f'
            }}>
              <input
                type="checkbox"
                checked={(extras[produto.id] || []).includes(String(item.id))}
                onChange={() => selecionarExtra(produto.id, item.id)}
                style={{
                  width: 20,
                  height: 20,
                  accentColor: '#c084fc'
                }}
              />
              <span>
                {item.nome} — R$ {Number(item.preco).toFixed(2)}
              </span>
            </label>
          ))}

          <h3>
            Preço unitário: R$ {calcularPreco(produto).toFixed(2)}
          </h3>

          <label>Quantidade</label>

          <input
            type="number"
            min="1"
            value={quantidades[produto.id] || 1}
            onChange={e => setQuantidades({
              ...quantidades,
              [produto.id]: Math.max(1, Number(e.target.value))
            })}
            style={campo}
          />

          <button
            onClick={() => adicionarCarrinho(produto)}
            style={{
              width: '100%',
              padding: 15,
              border: 0,
              borderRadius: 10,
              background: '#c084fc',
              color: '#170d20',
              fontWeight: 'bold',
              fontSize: 16
            }}
          >
            + Adicionar ao carrinho
          </button>
        </section>
      ))}

      <section id="carrinho" style={{
        background: '#2b1938',
        padding: 18,
        borderRadius: 16,
        marginTop: 25
      }}>
        <h2>🛒 Meu carrinho</h2>

        {carrinho.length === 0 && (
          <p>Seu carrinho está vazio.</p>
        )}

        {carrinho.map(item => (
          <div key={item.chave} style={{
            padding: 12,
            borderBottom: '1px solid #704a83'
          }}>
            <b>{item.nome}</b>
            <p>Tamanho: {item.tamanho}</p>
            <p>Quantidade: {item.quantidade}</p>

            {item.adicionais.length > 0 && (
              <p>
                Adicionais: {item.adicionais.map(extra => extra.nome).join(', ')}
              </p>
            )}

            <p>Subtotal: R$ {item.subtotal.toFixed(2)}</p>

            <button
              onClick={() => removerCarrinho(item.chave)}
              style={{
                padding: 9,
                background: '#71334c',
                color: 'white',
                border: 0,
                borderRadius: 8
              }}
            >
              Remover
            </button>
          </div>
        ))}

        <h2 style={{ color: '#c084fc' }}>
          Total: R$ {total.toFixed(2)}
        </h2>
      </section>

      <section style={{
        background: '#2b1938',
        padding: 18,
        borderRadius: 16,
        marginTop: 20
      }}>
        <h2>📦 Finalizar pedido</h2>

        <form onSubmit={enviarPedido}>
          <label>Nome completo</label>
          <input
            value={nome}
            onChange={e => setNome(e.target.value)}
            placeholder="Seu nome"
            style={campo}
            required
          />

          <label>Telefone</label>
          <input
            type="tel"
            value={telefone}
            onChange={e => setTelefone(e.target.value)}
            placeholder="(21) 99999-9999"
            style={campo}
            required
          />

          <h3>🚚 Como deseja receber?</h3>

          <select
            value={tipoEntrega}
            onChange={e => setTipoEntrega(e.target.value)}
            style={campo}
            required
          >
            <option value="Entrega">Entrega no endereço</option>
            <option value="Retirada">Retirar no local</option>
          </select>

          {tipoEntrega === 'Entrega' && (
            <>
              <label>Endereço de entrega</label>
              <textarea
                value={endereco}
                onChange={e => setEndereco(e.target.value)}
                placeholder="Rua, número, bairro e complemento"
                style={{ ...campo, minHeight: 90 }}
                required
              />
            </>
          )}

          <h3>💳 Forma de pagamento</h3>

          <select
            value={pagamento}
            onChange={e => setPagamento(e.target.value)}
            style={campo}
            required
          >
            <option value="Pix">Pix</option>
            <option value="Dinheiro">Dinheiro</option>
            <option value="Cartão de crédito">Cartão de crédito</option>
            <option value="Cartão de débito">Cartão de débito</option>
          </select>

          <label>Observações do pedido</label>
          <textarea
            value={observacao}
            onChange={e => setObservacao(e.target.value)}
            placeholder="Alguma informação adicional?"
            style={{ ...campo, minHeight: 80 }}
          />

          <button
            type="submit"
            disabled={enviando || carrinho.length === 0}
            style={{
              width: '100%',
              padding: 17,
              border: 0,
              borderRadius: 12,
              background: enviando || carrinho.length === 0
                ? '#765d80'
                : '#25D366',
              color: 'white',
              fontWeight: 'bold',
              fontSize: 17
            }}
          >
            {enviando ? 'Registrando pedido...' : 'Registrar pedido'}
          </button>
        </form>

        {linkWhatsApp && (
          <a
            href={linkWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: 'block',
              textAlign: 'center',
              marginTop: 18,
              padding: 18,
              borderRadius: 12,
              background: '#25D366',
              color: '#102b19',
              textDecoration: 'none',
              fontWeight: 'bold',
              fontSize: 17
            }}
          >
            📲 Abrir WhatsApp e enviar pedido
          </a>
        )}
      </section>

      <footer style={{
        textAlign: 'center',
        padding: 30,
        color: '#c084fc'
      }}>
        Couto's Açaí 💜
      </footer>
    </main>
  )
}

export default function App() {
  return window.location.pathname === '/admin'
    ? <Admin />
    : <Loja />
}
