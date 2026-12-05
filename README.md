# Organizador pessoal

Aplicativo Android offline em português para tarefas, faculdade, despesas e planejamento de refeições. Interface escura com destaques neon. Android 10 (API 29) ou superior.

## Funcionalidades

Consulte [o escopo](docs/escopo.md). A aba Mercado traz uma sugestão semanal editável para uma pessoa. Os gastos classificados como Mercado alimentam a meta mensal de R$ 500. O cardápio sugere o preparo das bases que faltam para dois dias. Os avisos acadêmicos aparecem dentro do app.

## Executar

Com JDK 17, Android SDK 35 e Gradle 8.9, execute `gradle assembleDebug` na raiz. O APK fica em `app/build/outputs/apk/debug/app-debug.apk`. Para instalar em um aparelho conectado por USB, execute `gradle installDebug`.

O workflow **Compilar Android** no GitHub Actions também gera um APK de teste como artefato da execução. Builds temporários podem ter assinaturas de depuração diferentes. Para distribuir atualizações duradouras, use uma chave de release estável mantida fora do repositório e publique o APK assinado em Releases.

Para experimentar a interface no computador, abra `app/src/main/assets/index.html` em um navegador com armazenamento local habilitado. Os dados dessa prévia ficam no navegador. Execute `node --test tests/model.test.cjs` para testar as regras de agenda e preparo.

## Dados e backup

Sem contas, biometria, analytics ou permissão de internet. No Android, os registros ficam nas preferências privadas da instalação. O backup do Android está habilitado e segue as configurações do usuário, da conta e do aparelho. A restauração depende da disponibilidade desse backup.

## Estrutura

- `app/src/main/java/` contém a atividade Android e o acesso ao armazenamento.
- `app/src/main/assets/` contém a interface local, os estilos e as regras de negócio.
- `tests/` contém os testes das regras de negócio.
- `.github/workflows/` contém a compilação automatizada.
