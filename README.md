# Pokédex TCG

Controle da coleção de cartas Pokémon TCG: um espaço para cada um dos 1.025 Pokémon, com o tipo da carta (Normal, Foil ou Full art) e a posição de cada um nas pastas. Cada pessoa entra com e-mail e senha e tem a própria coleção, salva na nuvem. Contas antigas, criadas com nome de usuário, continuam entrando pelo nome.

Sem o Firebase configurado (`firebase-config.js` com `null`), o app funciona sem login e guarda tudo só no aparelho.

---

## 1. Criar o projeto no Firebase (uns 10 minutos)

1. Entre em https://console.firebase.google.com com sua conta Google e clique em **Criar um projeto**. Nome: `pokedex-tcg`. Pode desligar o Google Analytics.
2. **Deixe o projeto no plano Spark, o gratuito.** Não adicione cartão nem mude para o plano Blaze.
3. No menu da esquerda, **Criação → Authentication → Vamos começar**. Em **Método de login**, escolha **E-mail/senha**, ligue só a primeira chave e salve.
4. Ainda em Authentication, vá em **Configurações → Domínios autorizados → Adicionar domínio** e coloque `SEU-USUARIO.github.io` (com o seu usuário do GitHub).
5. No menu, **Criação → Firestore Database → Criar banco de dados**. Local: `southamerica-east1 (São Paulo)`. Modo: **produção**.
6. No Firestore, abra a aba **Regras**, apague o que estiver lá, cole todo o conteúdo do arquivo `firestore.rules` e clique em **Publicar**.
7. Clique na engrenagem ao lado de "Visão geral do projeto" → **Configurações do projeto**. Em **Seus apps**, clique no ícone `</>` (Web), dê o apelido `pokedex-tcg` e registre. **Não** marque o Firebase Hosting.
8. O Firebase mostra um bloco `const firebaseConfig = { ... }`. Copie só o que está entre as chaves, com as chaves.
9. Abra `firebase-config.js` e troque `null` pelo que você copiou, assim:

```js
window.FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

Esses dados não são uma senha e podem ficar num repositório público: quem protege as coleções são as regras do passo 6.

## 2. Colocar no ar com o GitHub Pages

1. No GitHub, crie um repositório **público** chamado `pokedex-tcg`.
2. **Add file → Upload files** e arraste todos os arquivos desta pasta, incluindo a pasta `img`. Clique em **Commit changes**.
3. Vá em **Settings → Pages**. Em *Source*, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`, e salve.
4. Em um ou dois minutos o app fica em `https://SEU-USUARIO.github.io/pokedex-tcg/`.

Para editar `firebase-config.js` depois, abra o arquivo no GitHub e clique no lápis.

## 3. Levar a coleção que você já tem

1. Na versão antiga (a de teste), abra **Configurações → Copiar backup** e guarde o texto.
2. No app novo, crie sua conta, abra **Configurações → Restaurar um backup**, cole o texto e confirme.

Se alguém já usava o app neste mesmo endereço antes de existir o login, ao criar a conta o app pergunta se quer levar as cartas do aparelho para a conta.

## 4. Instalar no celular

Abra o endereço no Chrome do Android, toque no menu ⋮ e escolha **Instalar app** (ou **Adicionar à tela inicial**). No iPhone, use o Safari: compartilhar → **Adicionar à Tela de Início**.

## Limites do plano gratuito

- O plano Spark não cobra nada. Se algum limite estourar, o serviço para até o limite renovar, sem gerar conta para pagar.
- O app gasta pouco: 1 leitura ao abrir, e 1 gravação a cada sequência de marcações (ele junta as mudanças feitas em menos de 1 segundo). Também guarda uma cópia no aparelho, então abrir de novo quase não gasta leituras.
- As regras deixam cada pessoa ler e gravar só a própria coleção, e recusam documentos com campos estranhos ou grandes demais.
- Para acompanhar o uso: **Firestore Database → Uso**, e **Authentication → Usuários** para ver as contas criadas.
- Depois que seus amigos criarem as contas, dá para fechar novos cadastros em **Authentication → Configurações → Ações do usuário**, desmarcando a criação de contas. O console pode pedir para atualizar para o "Firebase Authentication with Identity Platform", que continua gratuito nesse uso.

## Senhas esquecidas

Na tela de entrar, **Esqueci minha senha** manda um link para o e-mail da conta. O plano gratuito permite 150 desses e-mails por dia.

- Para os e-mails saírem em português, abra **Authentication → Modelos**, clique no lápis do modelo **Redefinição de senha** e escolha o idioma **Português (Brasil)**. Faça o mesmo em **Alteração de endereço de e-mail** e **Verificação de endereço de e-mail**.
- Os e-mails saem de um endereço `noreply@SEU-PROJETO.firebaseapp.com` e às vezes caem no spam.
- Contas antigas, de nome de usuário, não têm e-mail para receber o link. Quem tem uma conta assim pode ir em **Configurações → Adicionar e-mail**: o Firebase manda um link de confirmação e, depois do clique, a pessoa passa a entrar com o e-mail e a mesma senha, com as mesmas cartas.
- Se alguém de conta antiga esquecer a senha antes de adicionar o e-mail, apague a conta em **Authentication → Usuários**. A pessoa cria uma conta nova e restaura um backup.

## Ao atualizar o app

Depois de trocar arquivos no repositório, aumente o número em `CACHE = 'pokedex-tcg-v6'` no arquivo `sw.js` (por exemplo para `v7`), para os celulares baixarem a versão nova.

## Créditos

Imagens dos Pokémon: renders do Pokémon HOME, via o projeto PokéAPI/sprites. Pokémon e seus nomes são marcas de Nintendo, Creatures e GAME FREAK. Projeto de fã, sem fins lucrativos.
