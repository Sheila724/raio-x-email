<div align="center">

<img src="favicon.svg" width="72" alt="">

# Raio-X de um e-mail

**Cole o cabeçalho de um e-mail e veja por onde a mensagem passou, quanto tempo ficou em cada servidor e se SPF, DKIM e DMARC confirmam o remetente.**

Tudo roda no navegador. Nenhum cabeçalho é enviado para servidor nenhum.

[**▶ Testar agora**](https://sheila724.github.io/raio-x-email/) · [Como funciona](#como-funciona) · [Rodar localmente](#rodar-localmente)

![HTML](https://img.shields.io/badge/HTML-E34F26?logo=html5&logoColor=white)
![CSS](https://img.shields.io/badge/CSS-1572B6?logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black)
![Sem dependências](https://img.shields.io/badge/depend%C3%AAncias-0-2ea44f)
![Privacidade](https://img.shields.io/badge/dados-ficam%20no%20navegador-081221)

<img src="docs/animacao.gif" width="640" alt="Envelope percorrendo os servidores até a caixa de entrada; no fim, os selos SPF, DKIM e DMARC carimbam o resultado">

</div>

---

## Por que existe

No suporte técnico, duas perguntas aparecem o tempo todo: *"por que esse e-mail caiu no spam?"* e *"isso é golpe?"*. A resposta quase sempre está no cabeçalho da mensagem, só que ninguém gosta de ler dezenas de linhas `Received` e `Authentication-Results`.

O Raio-X transforma esse cabeçalho em algo que dá para entender em poucos segundos e explicar para o cliente.

## O que ele mostra

![Tela principal com o exemplo de golpe](docs/golpe.png)

- **Veredito**: *Parece legítimo*, *Atenção* ou *Provável falsificação*, com o motivo principal.
- **Selos de SPF, DKIM e DMARC**: aprovado, ausente, suspeito ou reprovado, com a data da mensagem.
- **Caminho da mensagem**: um envelope percorre cada servidor. Trechos sem criptografia aparecem tracejados em vermelho; atrasos acima de 5 minutos, em laranja.
- **Onde o tempo foi gasto**: uma barra proporcional mostra em qual servidor a mensagem ficou parada.
- **Verificações explicadas em português simples**, por ordem de gravidade.
- **Rastreio salto a salto**, no estilo de rastreio de encomenda.
- **Resumo pronto para colar no chamado**, com botão de copiar.

### Exemplo: e-mail que chegou atrasado

A mensagem ficou **47 min** presa no filtro antispam. A barra deixa isso claro de imediato:

<img src="docs/atrasado.png" width="720" alt="Exemplo de e-mail atrasado: a barra de tempo fica quase toda em laranja no filtro">

### Verificações e rastreio

![Lista de verificações](docs/verificacoes.png)

![Rastreio salto a salto](docs/rastreio.png)

### Resumo para o chamado

![Campos principais e resumo pronto para copiar](docs/resumo.png)

### Tema escuro e celular

<p>
<img src="docs/tema-escuro.png" width="620" alt="Tema escuro">
<img src="docs/celular.png" width="200" alt="Versão para celular, com a rota na vertical">
</p>

## Como usar

1. Copie o cabeçalho completo da mensagem:
   - **Gmail:** abra o e-mail › ⋮ › *Mostrar original*
   - **Outlook (app):** *Arquivo* › *Propriedades* › *Cabeçalhos da Internet*
   - **Outlook na web:** ⋯ › *Exibir* › *Exibir detalhes da mensagem*
   - **Thunderbird:** `Ctrl+U` (código-fonte da mensagem)
   - **Roundcube (cPanel):** *Mais* › *Mostrar código-fonte*
2. Cole no campo **Cole o cabeçalho**. A análise acontece sozinha.
3. Clique em **Ver o trajeto de novo** para repetir a animação, ou em **Copiar resumo** para levar o resultado ao chamado.

Para testar sem um e-mail real, há três exemplos prontos: **Golpe** (se passa por banco), **Atrasado** (47 min no filtro) e **Legítimo**.

## Como funciona

O cabeçalho é lido inteiro no navegador, em JavaScript puro:

1. As linhas dobradas são juntadas e cada campo é separado (`Received`, `Authentication-Results`, `From`, `Return-Path`, `Reply-To`, `DKIM-Signature`…). Assuntos codificados (`=?UTF-8?B?…?=`) são decodificados.
2. As linhas `Received` são lidas de baixo para cima para montar o caminho: origem, servidor, IP, protocolo (`ESMTPS`, `SMTP`, `LMTP`…), uso de TLS e horário de cada salto.
3. O tempo de cada trecho é a diferença entre os horários de chegada.
4. Os resultados de SPF, DKIM e DMARC vêm do `Authentication-Results` gravado pelo servidor de destino (ou do `Received-SPF`).
5. As regras abaixo geram as verificações e o veredito.

| Verificação | O que indica |
|---|---|
| DMARC reprovado | O domínio do `From` não foi confirmado nem por SPF nem por DKIM. É o sinal mais forte de falsificação. |
| SPF aprovou outro domínio | O SPF passou, mas para o domínio do envelope e não para o do remetente visível. |
| DKIM ausente, inválido ou de outro domínio | Nada garante que o conteúdo saiu do domínio do remetente sem alteração. |
| Nome de exibição enganoso | O nome mostra um endereço diferente do endereço real. |
| `Return-Path` / `Reply-To` de outro domínio | Devoluções ou respostas vão para outro lugar, um recurso comum em golpes. |
| Domínio com punycode (`xn--`) | Pode imitar um endereço conhecido. |
| Atraso acima de 5 min | Fila, greylisting ou filtro antispam segurando a mensagem. |
| Trecho sem TLS | A mensagem trafegou sem criptografia entre dois servidores. |
| `Message-ID` de outro domínio | Indício fraco: comum quando se usa um serviço de envio terceirizado. |

## Estrutura do projeto

```
raio-x-email/
├── index.html            estrutura da página
├── css/
│   └── style.css         visual (tema claro/escuro, layout, selos, rastreio)
├── js/
│   ├── exemplos.js       os 3 cabeçalhos fictícios
│   ├── analise.js        leitura do cabeçalho e regras de verificação
│   └── app.js            interface: veredito, selos, rota animada, barra de tempo, rastreio
├── favicon.svg           ícone (+ favicon.ico, favicon-32.png, apple-touch-icon.png)
└── docs/                 imagens deste README
```

Sem frameworks, sem build e sem dependências: só HTML, CSS e JavaScript. A rota e os selos são desenhados em SVG.

## Rodar localmente

Basta abrir o `index.html` no navegador. Se preferir um servidor local:

```bash
git clone https://github.com/Sheila724/raio-x-email.git
cd raio-x-email
python3 -m http.server 8000
# abra http://localhost:8000
```

## Publicar no GitHub Pages

1. No repositório, vá em **Settings › Pages**.
2. Em **Build and deployment**, escolha **Deploy from a branch**.
3. Selecione a branch **main** e a pasta **/ (root)** e salve.
4. Em cerca de um minuto, o site fica em `https://sheila724.github.io/raio-x-email/`.

## Limitações

- A análise é **simplificada**. O resultado oficial de SPF, DKIM e DMARC é o que o servidor de destino gravou no cabeçalho; a ferramenta não consulta DNS.
- O alinhamento de domínios trata sufixos comuns (`.com.br`, `.co.uk`…), mas não usa a lista completa de sufixos públicos.
- Os horários dependem dos relógios de cada servidor; quando eles não batem, a ferramenta avisa.

## Privacidade

Nenhum dado sai do navegador: não há back-end, nem requisições com o conteúdo colado, nem armazenamento. Os exemplos usam apenas domínios `example.*` e IPs reservados para documentação (RFC 5737).

---

Feito por **Sheila** · [LinkedIn](https://www.linkedin.com/in/sheila-alvesaraujo) · [GitHub](https://github.com/Sheila724)
