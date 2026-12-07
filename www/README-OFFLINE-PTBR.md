# Soccer Life Offline — edição independente

Esta edição mantém o jogo e seus recursos locais, mas remove a dependência operacional de anúncios, compras e verificações de conectividade.

## Alterações aplicadas

- Temporadas/carreira completa liberadas localmente; a barreira de temporada premium deixa de bloquear o avanço.
- Ações anteriormente premiadas por vídeo entregam o mesmo callback/recompensa sem abrir anúncio.
- AdMob e Google Play Billing desativados no código da edição offline.
- Inicialização de monetização, sincronização de compras e atualização remota desativadas.
- Consultas de conectividade usadas pelo desbloqueio de temporada removidas.
- Recursos do jogo (HTML, JavaScript, imagens, áudio e fontes) empacotados em `www/`.
- Manifesto Android preparado para remover a permissão `INTERNET` também durante a fusão de manifestos.
- Progresso continua usando armazenamento local do WebView (`localStorage`).

## Requisitos para gerar o APK

- Node.js LTS e npm
- Python 3
- Android Studio / Android SDK instalado
- JDK compatível com o Gradle/Android Gradle Plugin gerado pelo Capacitor

## Windows

Execute `build-android.bat`.

## Linux/macOS

Execute `./build-android.sh`.

O primeiro build baixa as dependências npm e cria o projeto Android Capacitor. É necessário internet apenas na máquina de desenvolvimento durante essa preparação; o APK final carrega os arquivos do jogo localmente. Depois de compilado, a execução do jogo não requer internet.

O APK de depuração será criado em:

`android/app/build/outputs/apk/debug/app-debug.apk`

Para gerar APK de distribuição, abra `android/` no Android Studio, configure uma chave de assinatura própria e gere um APK assinado. O APK debug é instalável para testes, mas não é o artefato ideal para distribuição.

## Observações

- O `applicationId` desta edição é `com.SoccerLife.offline`, portanto ela é instalada como aplicativo separado e não substitui automaticamente uma instalação de outro pacote Soccer Life.
- Como o identificador do pacote e a assinatura são próprios, uma atualização futura deve usar o mesmo identificador e a mesma chave de assinatura.
- Recursos explicitamente externos (links de suporte, vídeos e compartilhamento para outros aplicativos) podem não abrir sem internet ou sem o aplicativo externo; não são necessários para jogar partidas, avançar temporadas ou salvar a carreira.
- Os saves de outra instalação Android não são migrados automaticamente. Exporte/importe a carreira dentro do jogo, se esse recurso estiver disponível na instalação de origem.
