# 06. Design de áudio

## Camadas sonoras de uma cena noir

1. **Ambiente contínuo:** chuva, cidade distante, zumbido de letreiro, rádio abafado. Volume baixo, em loop sem emenda audível.
2. **Música:** jazz lento, piano, contrabaixo, sax com reverb. Entra em momentos (não o tempo todo).
3. **Efeitos (SFX):** passos (variando por superfície: calçada molhada, madeira), porta, papel (pegar pista), isqueiro, trovão.
4. **Pontuação narrativa:** um acorde curto ao descobrir uma pista ou concluir um objetivo.

## No código (projeto-base)

- `src/systems/AudioManager.js`:
  - `sfx(key)` e `music(key)` verificam `this.cache.audio.exists(key)`: sem arquivo, não quebra.
  - `music()` espera o desbloqueio (`Phaser.Sound.Events.UNLOCKED`) se o áudio ainda estiver travado.
  - `startSyntheticRain()` gera chuva com ruído filtrado em Web Audio, ligado ao destino mestre do Phaser (respeita mudo e volume). É provisório até existir uma gravação.
- Chaves já usadas pelo código: `musica_rua`, `musica_escritorio` (música por cenário) e `pegar_pista`. Basta carregar arquivos com esses nomes no `PreloadScene`.

## Carregar

```js
// PreloadScene.preload: sempre OGG + MP3 (o navegador escolhe o que suporta)
this.load.audio('pegar_pista', [ 'assets/audio/pegar_pista.ogg', 'assets/audio/pegar_pista.mp3' ]);
this.load.audio('musica_rua', [ 'assets/audio/musica_rua.ogg', 'assets/audio/musica_rua.mp3' ]);
```

Vários efeitos curtos? Use um **audio sprite** (um arquivo + JSON de marcadores): `this.load.audioSprite('sfx', 'assets/audio/sfx.json', [ 'sfx.ogg', 'sfx.mp3' ])` e `this.sound.playAudioSprite('sfx', 'porta')`.

## Regras para celular

- O navegador bloqueia áudio até o primeiro toque. O Phaser destrava sozinho no primeiro toque/tecla; não chame `unlock()`. Carregue todo o áudio na Preload, antes do primeiro toque (no HTML5 Audio, áudio carregado depois fica travado até o próximo toque).
- `this.sound.pauseOnBlur = true` (padrão): pausa quando o app vai para segundo plano.
- Tamanho: música em OGG ~96-128 kbps mono/estéreo; efeitos curtos em mono. Uma música de 2 min ≈ 1,5-2 MB.
- Mudo global: `this.sound.mute = true` (botão "Som" no menu). Para salvar a preferência, guarde em `localStorage` separado do save do jogo.
- Variação: passos com `rate` aleatório entre 0.9 e 1.1 evitam repetição robótica.

## Onde conseguir áudio sem computador

- Bancos com licença livre (verifique a licença de cada arquivo e anote a autoria em um `CREDITOS.md`): freesound.org (CC0/CC-BY), opengameart.org.
- Gravar no próprio celular (chuva real, passos, porta) e cortar num editor de áudio Android.
- Nunca use músicas ou sons de outros jogos/filmes.
