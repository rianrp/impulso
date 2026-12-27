// English copy for the static demo. Only transform the UI source before bundling.
const labels={
 'lang="pt-BR"':'lang="en"',
 'Voo livre':'Free flight','Mapa 3D':'3D map','Terreno · N para voltar':'Terrain · N to return',
 'Terreno':'Terrain','Construções e vegetação':'Buildings and trees','Luz · ':'Light · ',
 'Alternar entre cidade e terreno':'Toggle city and terrain','Alternar horário':'Change time of day',
 'Alternar som':'Toggle sound','Som (M)':'Sound (M)','Tela cheia':'Fullscreen',
 'Aguardando o mapa • tentando reconectar…':'Waiting for map • reconnecting…',
 'Carregando o cenário…':'Loading scenery…','Voo pausado • Espaço para voltar':'Paused • Space to resume',
 'Pairando · B para retomar':'Hovering · B to fly','Velocidade normal':'Normal speed',
 'Velocidade':'Speed','Virar':'Turn','Altura':'Altitude','Ocultar':'Hide','Fechar':'Close',
 'VOO LIVRE':'FREE FLIGHT','Para onde voar?':'Where to next?','Cidade, bairro ou endereço':'City, neighborhood or address',
 'Buscar lugar':'Search places','Buscar':'Search','Voar':'Fly','Buscando…':'Searching…',
 'Nenhum resultado. Tente incluir a cidade.':'No results. Try including the city.',
 'Busca indisponível. Use os destinos ou coordenadas.':'Search unavailable. Try a destination or coordinates.',
 'Personalizado':'Custom location','Primeira pessoa':'First person','Terceira pessoa':'Third person',
 'Perseguição':'Chase','Frontal':'Front','Lateral':'Side','Órbita':'Orbit','Câmera lenta · 0,25×':'Slow motion · 0.25×',
 'Manhã':'Morning',"'Dia'":"'Day'",'Pôr do sol':'Sunset','Noite':'Night',
 'Nova York':'New York','Tóquio':'Tokyo','Quioto':'Kyoto','Londres':'London','São Francisco':'San Francisco',
 'Vitrines · SP':'Shops · SP','Travessia · SP':'Crosswalk · SP','Paulista · rua':'Paulista · street',
 'Impulso no GitHub':'Impulso on GitHub','adaptado':'adapted',
 'Gravação indisponível neste navegador':'Recording unavailable in this browser',
 'Gravação vazia. Aguarde o áudio iniciar e tente novamente.':'Empty recording. Wait for audio and try again.',
 'Gravação finalizada':'Recording saved','Não foi possível iniciar a gravação':'Could not start recording',
 'G para salvar':'G to save',
 "'N','NE','L','SE','S','SO','O','NO'":"'N','NE','E','SE','S','SW','W','NW'",
 'Use B para pairar e a roda do mouse para aproximar ou afastar a câmera. Arraste para guiar. Espaço pausa, V alterna a primeira pessoa e C troca a câmera. T muda o horário, M ativa o som e F abre a tela cheia.':'Press B to hover and scroll to zoom. Drag to steer. Space pauses, V switches to first person and C cycles cameras. T changes the light, M toggles sound and F opens fullscreen.',
 'R faz um giro, X dá um salto mortal e L ativa a câmera lenta. G inicia ou salva a gravação sem painel. Ative o som antes de gravar para incluir o áudio.':'R rolls, X flips and L toggles slow motion. Press G to start or save a recording without the HUD. Turn on sound first to include audio.'
}
function translate(s){
 for(const [pt,en] of Object.entries(labels))s=s.replaceAll(pt,en)
 return s
}
export const english={
 name:'impulso-english',enforce:'pre',
 transform(s,id){if(/\/src\/(main|sky|recorder)\.js$/.test(id))return translate(s)},
 transformIndexHtml:{order:'pre',handler:translate}
}
