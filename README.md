<div align="center">

Português · [English](README.en.md)

# IMPULSO

**Voe de capa sobre cidades reais, da Torre Eiffel às ruas de São Paulo.**

<a href="https://rianrp.github.io/impulso/"><strong>▶ Jogar no navegador</strong></a> &nbsp; · &nbsp; <a href="https://youtube.com/shorts/9u5qns5fVMQ">Ver o Short</a> &nbsp; · &nbsp; <a href="#start">Rodar localmente</a> &nbsp; · &nbsp; <a href="GUIA.md">Guia de voo</a> &nbsp; · &nbsp; <a href="LICENSE">MIT</a>

<a href="https://rianrp.github.io/impulso/?voo=copacabana"><img src="media/copacabana.jpg" width="100%" alt="Voo ao pôr do sol sobre a praia de Copacabana"></a>

**Three.js** &nbsp; / &nbsp; **WebGL 2** &nbsp; / &nbsp; **OpenStreetMap** &nbsp; / &nbsp; **v9.0**

</div>

O Impulso é um jogo de voo livre em 3D. Busque sua cidade, passe entre os prédios e grave o trajeto. O navegador monta o cenário enquanto você voa, usando dados geográficos públicos. Você só precisa de internet e de um navegador com WebGL 2. Os controles completos usam teclado e mouse.

## Seu primeiro voo

Para jogar pelo arquivo local, [baixe o ZIP](https://github.com/rianrp/impulso/raw/refs/heads/main/download/Impulso.zip), extraia os arquivos e abra `Impulso.html` no Chrome. A demo online está em inglês e o arquivo local está em português.

Clique no nome da cidade para mudar de destino. Experimente estes três voos.

- **[Copacabana](https://rianrp.github.io/impulso/?voo=copacabana)** — Siga a orla e use **T** para ver o pôr do sol.
- **[Travessia · SP](https://rianrp.github.io/impulso/?voo=travessia)** — Paire sobre a Paulista até o sinal fechar e veja os pedestres atravessarem.
- **[Paris](https://rianrp.github.io/impulso/?voo=paris)** — Contorne a torre, use **C** para mudar a câmera e **G** para gravar.

| W / S | A / D | ↑ / ↓ | Shift | B | G |
| --- | --- | --- | --- | --- | --- |
| Acelerar / frear | Virar | Subir / descer | Turbo | Pairar | Gravar / salvar |

<p align="center"><img src="media/paris.jpg" width="49%" alt="Paris"> <img src="media/sao-paulo.jpg" width="49%" alt="São Paulo"></p>

<a id="start"></a>

## Rodar localmente

Node.js 22.12+ · npm

```sh
git clone https://github.com/rianrp/impulso.git
cd impulso
npm ci
npm run dev
```

Abra o endereço exibido pelo Vite. Use `npm test` para rodar os testes. Com `npm run build`, você gera o site em `dist/` e um arquivo portátil em `dist/Impulso.html`. Os mapas ainda precisam de internet. Use `npm run pages` para gerar a demo em inglês em `docs/index.html`.

## Como a cidade ganha vida

Um Web Worker processa o terreno e as plantas dos edifícios. Perto da rua, o jogo acrescenta vitrines, semáforos e até 88 pedestres animados na GPU. O trânsito e as fachadas são simulações. A cobertura varia por região e os servidores públicos podem limitar solicitações.

[Conheça a arquitetura e os créditos](GUIA.md) · [Contribua](CONTRIBUTING.md) · [Relate um problema](https://github.com/rianrp/impulso/issues/new/choose)

## Compartilhe seu voo

Qual lugar você reconheceu do alto? Grave um trecho com **G** e compartilhe o vídeo com o nome da cidade. Se curtiu o projeto, deixe uma ⭐ no GitHub.

O código original usa a [licença MIT](LICENSE). Os mapas, as imagens, as fontes e as bibliotecas têm [créditos e licenças próprias](GUIA.md#dados-e-créditos).
