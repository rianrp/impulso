# Impulso 9.0

Voe de capa sobre cidades reais, do alto das nuvens até as faixas de pedestres. O Impulso usa Three.js e WebGL 2 para montar o cenário durante o voo com dados geográficos públicos. Não precisa de chave de API.

## Como jogar

Com Node.js 22.12+ e npm instalados, execute no terminal

```sh
git clone https://github.com/rianrp/impulso.git
cd impulso
npm ci
npm run dev
```

Abra o endereço mostrado pelo Vite em um navegador com WebGL 2 e conexão à internet. Para gerar a versão portátil, execute `npm run build` e abra `dist/Impulso.html` no Chrome. Outra opção é executar `npm run preview` após o build e acessar [o servidor local](http://127.0.0.1:5193/).

O voo começa em Paris, em frente à Torre Eiffel. O relógio mostra a hora do lugar onde você está voando. Para fazer a passagem com luz diurna a qualquer hora, aperte **T** até aparecer **Dia**.

![Paris](voo.jpg)

## Onde ver as novidades

| Destino | O que observar |
| --- | --- |
| Travessia · SP | Espere um ciclo do semáforo e observe os grupos atravessando em sentidos opostos. |
| Vitrines · SP | Observe quem para em frente às lojas e alterne a iluminação com **T**. Use **B** para retomar o voo. |
| Paulista · rua | Observe o semáforo mudar, as filas antes das travessias, o meio-fio e o piso tátil. |
| Dubai | Recuos, coroamentos circulares e pontas nas torres. |
| Quioto | Telhas, portas e persianas das casas pequenas. |
| Paris | Sacadas e equipamentos nas coberturas. Use **T** para comparar dia e noite. |
| Copacabana | Marolas, reflexos do céu e mudança de cor junto à praia. |

As janelas usam uma projeção que simula cômodos ao mover a câmera. As sacadas próximas compartilham uma única chamada de desenho. Em áreas densas, o jogo divide os edifícios em grupos para descartar os que ficam fora da câmera. As formas dos topos e os objetos são estimativas visuais. A planta e a altura de referência continuam vindo do mapa. Os créditos da imagem aérea e dos dados permanecem na tela.

## Pedestres na versão 9.0

Cada pedestre percorre um trecho de calçada, para diante de uma vitrine ou espera para atravessar. A simulação usa o mesmo relógio dos semáforos e dos veículos. Pressione **Espaço** para pausar a cena. Na Paulista, o ciclo dura 34 segundos para dar tempo de cruzar os 29 metros da avenida.

Até 88 pedestres a menos de 138 metros do jogador compartilham uma chamada de desenho. O movimento de braços, pernas e cabeça é calculado na GPU. O jogo estima trajetos curtos a partir das vias e fachadas disponíveis. Em locais com dados incompletos pode haver falhas de alinhamento ou sobreposição. A multidão é fictícia e não requer novas consultas ao mapa.

## Voo baixo

O jogo estima calçadas e travessias a partir das linhas de vias e da largura de cada classe de rua. Cruzamentos precisam de um nó em comum no mapa. As fachadas voltadas para a via ganham portarias ou vitrines fictícias. Os semáforos usam ciclos simulados de 24 segundos nas ruas comuns e os carros freiam nas rotas associadas. As posições podem divergir da realidade, principalmente em desníveis, rotatórias e trechos com vias divididas.

Os detalhes usam uma malha compartilhada limitada a 32 mil triângulos e uma textura de lojas desenhada no navegador. A camada é reconstruída ao mudar de região ou percorrer cerca de 45 metros e desaparece no voo alto. Ela reutiliza os dados do mapa e dispensa novas chamadas externas.

## Cidades no modo gratuito

O jogo abre sem chave. Use **B** para pairar e **N** para comparar os quarteirões com o terreno. A tecla oculta também árvores, trânsito e sombras locais. O relevo, as vias desenhadas, alguns monumentos e as colisões permanecem. Se a imagem aérea demorar ou falhar, aparece o mapa vetorial.

A planta de cada imóvel vem do mapa. A altura pode ser estimada. O módulo `architecture.js` usa o contorno, a altura, a presença de pátios e o uso do solo para sugerir uma fachada. Quando disponível, uma cor hexadecimal do imóvel orienta a pintura. O módulo `palette.js` usa as imagens já baixadas para aproximar a tonalidade regional das coberturas. A resolução pode misturar vários imóveis. Janelas, iluminação e inclinações são simulações.

## Jogar e gravar no modo gratuito

Abra Impulso.html no Chrome com internet e aceleração gráfica. Aguarde o terreno e as construções. Clique no nome da cidade para buscar um endereço, escolher um destino ou informar coordenadas em graus decimais. Sul e oeste usam valores negativos.

| Comando | Ação |
| --- | --- |
| B | Pairar ou retomar o voo. Durante o voo parado, ↑ e ↓ mudam a altura. |
| Roda do mouse | Aproximar ou afastar a câmera em terceira pessoa |
| W / S | Acelerar ou frear até pairar. Solte S para repetir a arrancada. |
| A / D ou ← / → | Virar |
| ↑ / ↓ ou E / Q | Subir ou mergulhar |
| Arrastar | Guiar o voo |
| Shift | Turbo com onda de choque ao cruzar 343 m/s. Solte para desacelerar. |
| R / X | Fazer um giro ou uma cambalhota |
| Espaço / L | Pausar ou alternar câmera lenta |
| V / C | Primeira pessoa ou troca entre perseguição, frontal, lateral, órbita e drone |
| T | Alternar hora local, manhã, meio-dia solar, pôr do sol e noite |
| N | Mostrar ou ocultar quarteirões no mapa gratuito |
| H / F | Ocultar o painel ou abrir tela cheia |
| M | Ligar ou desligar o áudio |
| G | Começar a gravar ou salvar a gravação no navegador |

Para conferir a escala, escolha **Paulista · rua**. Você começa pairando no canteiro central. A câmera lateral fica a dois toques de C. O personagem tem cerca de 1,8 m quando esticado e os carros têm de 3,8 a 4,3 m de comprimento. Todos compartilham a mesma perspectiva. Um objeto a poucos metros ainda pode cobrir boa parte de um prédio mais distante.

Para gravar, espere o cenário carregar e ligue o áudio com M antes de pressionar G. O gravador utiliza o som do jogo e mantém os créditos do mapa. O arquivo é gerado localmente, sem microfone, com até 1920 × 1080 e 30 quadros por segundo. O formato e a fluidez dependem do navegador e da máquina. Prefira clipes curtos, pois a gravação ocupa memória até ser salva. Os controles completos foram pensados para teclado.

## Como o cenário funciona

- O jogo usa Three.js e WebGL 2. Um Web Worker com OffscreenCanvas processa os mapas e a malha de elevação ao redor do jogador. Casas retangulares podem compartilhar modelos 3D. Construções irregulares seguem os polígonos vetoriais e preservam os pátios internos mapeados. O satélite e as construções são fontes independentes e podem divergir. A Torre Eiffel é um modelo próprio de treliças e plataformas. A projeção limita o voo perto dos polos.
- A hora local vem do relógio do aparelho, da posição e do fuso estimado. SunCalc calcula a posição do sol e da lua. Os horários alternativos servem para filmar. As nuvens usam camadas translúcidas e os reflexos da água são simulados. A meteorologia não é ao vivo.
- Os carros seguem trechos de ruas mapeados e reaparecem no começo do percurso. Há uma área sem trânsito simulado de 340 m em torno do Cristo. O filtro de vias depende das etiquetas dos mapas. A faixa, a mão de direção, o tráfego e as luzes dos prédios são simulações. Viadutos e túneis podem ter diferenças de altura. Não há dados ao vivo de veículos.
- No Rio, a malha tem mais detalhe no Corcovado e no Pão de Açúcar. As alturas dos cumes foram ajustadas e amostras incorretas perto de Vidigal foram substituídas. O Cristo, o MASP e o trecho da Paulista são modelos aproximados. Casas pequenas podem receber telhados inclinados e fachadas geradas a partir das plantas disponíveis. Não há fotogrametria individual.
- A cobertura e as datas variam. Enquanto os mapas chegam podem aparecer áreas vazias, emendas e mudanças de textura. A colisão consulta os contornos dos edifícios próximos e preserva pátios mapeados. A altura dos telhados e os monumentos têm aproximações. Os servidores públicos podem demorar ou limitar uso. A busca envia apenas a consulta submetida ao Photon. Os provedores de mapa recebem pedidos das regiões visitadas.

## Desenvolvimento

Use Node.js 22.12+ e npm. Rode `npm ci` e `npm run dev`. Use `npm test` para verificar o filtro viário, o Corcovado, a escala da torre, as colisões e as variações de arquitetura. Para gerar a distribuição rode `npm run build`. O diretório dist contém o site estático e Impulso.html. O arquivo HTML poderá ser hospedado sozinho como index.html em um servidor HTTPS. Não é necessária chave de API. Antes de distribuir em grande escala, confira as condições de uso dos provedores e planeje a hospedagem.

## Dados e créditos

- [OpenFreeMap](https://openfreemap.org/) · © [OpenMapTiles](https://openmaptiles.org/) · dados © [colaboradores do OpenStreetMap](https://www.openstreetmap.org/copyright), ODbL. Busca de locais por [Photon](https://github.com/komoot/photon).
- Relevo de [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). [EOxCloudless](https://cloudless.eox.at) by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- No Japão, a camada aérea [国土地理院 · GSI Japan](https://maps.gsi.go.jp/help/use.html) tem prioridade nas áreas atendidas. O ano varia conforme a região. As imagens são adaptadas para o relevo e recebem sobreposições de ruas, água e objetos. Mantenha os créditos nas gravações.
## Licença

O código original do Impulso é distribuído sob a [licença MIT](LICENSE). Dados geográficos, imagens de terceiros, bibliotecas e fontes seguem suas próprias licenças. Preserve as atribuições ao compartilhar imagens ou vídeos do jogo.
