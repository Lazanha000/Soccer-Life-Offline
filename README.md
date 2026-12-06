# 1. Entra na pasta do projeto
cd "C:\Users\Davi\Downloads\Soccer-Life-Offline-1.14.0-main"

# 2. Cria o README.md limpo e direto
@"
<div align="center">

# Soccer Life - Offline Edition

Simulador de carreira de futebol baseado em lances e decisões.

[![Última Versão](https://img.shields.io/github/v/release/Lazanha000/Soccer-Life-Offline-1.14.0?style=flat-square&color=blue)](https://github.com/Lazanha000/Soccer-Life-Offline-1.14.0/releases/latest)
[![Build Status](https://img.shields.io/github/actions/workflow/status/Lazanha000/Soccer-Life-Offline-1.14.0/build-apk.yml?style=flat-square&label=Build)](https://github.com/Lazanha000/Soccer-Life-Offline-1.14.0/actions)
[![Plataforma](https://img.shields.io/badge/Plataforma-Android%20%7C%20Web-lightgrey?style=flat-square)]()

</div>

---

## Download

A versão mais recente para Android está disponível na página de lançamentos:

**[Baixar APK (Android)](https://github.com/Lazanha000/Soccer-Life-Offline-1.14.0/releases/latest)**

### Instalação
1. Acesse a página de Releases e baixe o arquivo `app-release.apk`.
2. No dispositivo Android, permita a instalação de aplicativos de fontes desconhecidas.
3. Abra o arquivo baixado para instalar.

---

## Tecnologia e Build

O projeto utiliza uma base em HTML5/JavaScript empacotada com **Capacitor** para gerar o aplicativo Android nativo.

O repositório conta com uma automação via **GitHub Actions** (`.github/workflows/build-apk.yml`). A cada push na branch `main`, a pipeline executa as seguintes etapas:
- Instalação do ambiente Node.js e Java 21.
- Sincronização dos arquivos web com o projeto Android.
- Geração da Keystore de assinatura.
- Compilação do APK via Gradle.
- Publicação automática na aba de Releases.

---

## Estrutura do Repositório

- `/www`: Arquivos base do jogo (HTML, JS, CSS, mídia).
- `/.github/workflows`: Configurações de automação do GitHub Actions.
- `/android`: Projeto nativo gerado pelo Capacitor (oculto no repositório).
"@ | Out-File -FilePath "README.md" -Encoding utf8

# 3. Envia a atualização
git add README.md
git commit -m "Atualizando README para formato direto e profissional"
git push origin main
