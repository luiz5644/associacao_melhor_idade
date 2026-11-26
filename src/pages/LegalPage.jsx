import React from 'react';

const EMAIL = 'mariassantiago2@gmail.com';
const UPDATED_AT = '26 de novembro de 2026';

const documents = {
  terms: {
    title: 'Termos de Uso',
    intro: 'Estes Termos explicam as regras para acessar e utilizar o site institucional da Associação Comunitária Qualidade de Vida.',
    topics: [
      {
        title: '1. Sobre o site',
        paragraphs: [
          'O site divulga informações sobre a Associação, suas atividades, eventos, história, galeria, depoimentos, patrocinadores e formas de apoio. O conteúdo tem finalidade informativa e comunitária.',
          'Horários, locais, programação e disponibilidade podem mudar. Confirme as informações com a Associação antes de se deslocar ou tomar decisões com base nelas. O site não oferece inscrição pública para atividades nem processa pagamentos ou doações dentro da plataforma.'
        ]
      },
      {
        title: '2. Uso permitido',
        paragraphs: ['Ao utilizar o site, você se compromete a não:'],
        bullets: [
          'tentar acessar o painel administrativo ou sistemas internos sem autorização;',
          'interferir no funcionamento, disponibilidade ou segurança do site, ou contornar controles de acesso;',
          'enviar código malicioso, realizar varreduras não autorizadas ou usar o site para fraude, assédio ou atividade ilegal;',
          'copiar, alterar ou distribuir conteúdo de modo que viole direitos da Associação ou de terceiros.'
        ]
      },
      {
        title: '3. Conteúdo e direitos de uso',
        paragraphs: [
          'Textos, identidade visual, fotografias, marcas, logotipos e demais materiais exibidos pertencem à Associação ou aos respectivos titulares. O acesso ao site não transfere direitos de propriedade intelectual nem concede autorização geral para reutilizar esses materiais.',
          'As fotografias de terceiros utilizadas pela Associação são publicadas com autorização dos titulares da imagem ou sob licença válida para o uso realizado. A Associação manterá os registros de autorização ou licença correspondentes.'
        ]
      },
      {
        title: '4. Fotografias e pedidos de autorização',
        paragraphs: [
          'A equipe administrativa utiliza fotografias, nomes, imagens e depoimentos para documentar atividades, preservar a história da Associação e divulgar suas ações comunitárias. Pessoas identificáveis devem ter autorizado a publicação, ou deve existir outra base legal aplicável. Para crianças e adolescentes, são observados o melhor interesse e as autorizações de responsáveis exigidas pela legislação.',
          `Para pedir autorização para usar uma fotografia, escreva para ${EMAIL}. Informe a imagem ou o endereço da página, o uso pretendido e onde pretende publicá-la. Aguarde autorização expressa antes de reproduzir, distribuir, editar ou republicar o material.`,
          `Se você acredita que uma fotografia ou outro conteúdo viola seus direitos ou está incorreto, envie um pedido para ${EMAIL}, indicando a página ou imagem, o motivo e uma forma de contato. A Associação poderá solicitar informações para confirmar a identidade e os direitos envolvidos e analisará pedidos de correção, restrição ou remoção.`
        ]
      },
      {
        title: '5. Área administrativa',
        paragraphs: [
          'O painel administrativo é restrito às pessoas autorizadas pela Associação. Cada pessoa autorizada deve manter suas credenciais em sigilo, não compartilhá-las e comunicar prontamente qualquer suspeita de uso indevido. A Associação poderá limitar, suspender ou revogar acessos quando necessário para proteger o sistema.'
        ]
      },
      {
        title: '6. Doações e patrocínios',
        paragraphs: [
          'O site pode apresentar uma chave PIX para apoio. A transferência é realizada no aplicativo ou canal da instituição financeira escolhida; o site não processa o pagamento. Antes de confirmar, confira no aplicativo bancário o beneficiário e os dados da operação. A Associação não solicita senha bancária ou código de autenticação pelo site.',
          'O formulário de interesse em patrocínio não envia os campos preenchidos ao servidor. Se a pessoa optar por abrir o WhatsApp, o site prepara uma mensagem com o nome da empresa informado. A pessoa decide se deseja abrir e enviar a mensagem.'
        ]
      },
      {
        title: '7. Disponibilidade e alterações',
        paragraphs: [
          'A Associação procura manter o site disponível e as informações atualizadas, mas não garante funcionamento ininterrupto nem ausência de erros. Poderão ocorrer interrupções para manutenção, atualizações, falhas técnicas ou causas fora do controle da Associação.',
          'O conteúdo destes Termos e do site pode ser alterado para refletir mudanças nas atividades ou na operação. A versão vigente e a data de atualização serão publicadas nesta página.'
        ]
      },
      {
        title: '8. Privacidade e legislação',
        paragraphs: [
          'O tratamento de dados pessoais relacionado ao site está descrito na Política de Privacidade. O uso do site também está sujeito à legislação brasileira aplicável. Nenhuma disposição destes Termos elimina direitos que não possam ser afastados por contrato.'
        ]
      },
      {
        title: '9. Contato',
        paragraphs: [`Para dúvidas ou solicitações sobre estes Termos, entre em contato pelo e-mail ${EMAIL}.`]
      }
    ]
  },
  privacy: {
    title: 'Política de Privacidade',
    intro: 'Esta Política descreve como a Associação Comunitária Qualidade de Vida trata dados pessoais em conexão com o site institucional, em conformidade com a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018).',
    topics: [
      {
        title: '1. Quem é responsável pelos dados',
        paragraphs: [
          `A controladora dos dados tratados conforme esta Política é a Associação Comunitária Qualidade de Vida, de Tabuleiro do Norte, Ceará. Para assuntos de privacidade, utilize ${EMAIL}.`
        ]
      },
      {
        title: '2. Dados técnicos e preferências de navegação',
        paragraphs: [
          'Informações técnicas de acesso podem incluir endereço IP, data e hora, navegador, dispositivo, páginas e solicitações. A infraestrutura processa dados técnicos para entregar o site, registrar requisições e ajudar na segurança; o limitador de tentativas do backend usa o endereço IP durante o processamento.',
          'Preferências de acessibilidade, como tamanho de fonte e alto contraste, ficam salvas no armazenamento local do navegador para lembrar a escolha.'
        ]
      },
      {
        title: '3. Dados dos administradores e uso do CPF',
        paragraphs: [
          'Para criar e administrar contas do painel, são tratados nome de usuário, CPF e e-mail. O CPF é usado para identificar e manter o cadastro administrativo e pode ser usado como identificador alternativo de login. Ele fica no cadastro do administrador e pode ser consultado por administradores autenticados; não é publicado nas páginas abertas ao público.',
          'As senhas são armazenadas em formato de hash, e não como texto aberto no banco de dados. O navegador administrativo pode guardar localmente o token de sessão e o último nome de usuário. A recuperação de senha pode gerar registros técnicos com token protegido por hash, validade e indicação de uso.'
        ]
      },
      {
        title: '4. Fotografias e depoimentos',
        paragraphs: [
          'A equipe administrativa cadastra fotografias, nomes, imagens e depoimentos para documentar atividades, preservar a história da Associação e divulgar suas ações. As fotografias de terceiros utilizadas pela Associação são publicadas com autorização dos titulares da imagem ou sob licença válida para o uso realizado. A Associação manterá os registros correspondentes.',
          `A publicação pode tornar a imagem acessível a visitantes da internet. Pessoas retratadas, responsáveis legais ou titulares de direitos podem pedir esclarecimentos, correção ou remoção pelo e-mail ${EMAIL}, indicando a imagem e a página. A Associação analisará a solicitação. Para crianças e adolescentes, devem ser observados o melhor interesse e as autorizações necessárias.`
        ]
      },
      {
        title: '5. Interesse em patrocínio e doações',
        paragraphs: [
          'Os campos do formulário de interesse em patrocínio ficam apenas na página e não são enviados ao backend pelo site. Se a pessoa optar por abrir o WhatsApp, o nome da empresa informado pode integrar a mensagem pré-preenchida. O contato só é enviado se a pessoa confirmar o envio.',
          'O site exibe a chave PIX configurada e pode oferecer um atalho para o WhatsApp. A transferência é feita no aplicativo bancário escolhido pelo doador; o site não recebe credenciais bancárias nem processa a transação.'
        ]
      },
      {
        title: '6. Finalidades e fundamentos do tratamento',
        paragraphs: [
          'Os dados são tratados para disponibilizar e proteger o site, limitar tentativas de acesso indevido, manter preferências de acessibilidade, autenticar administradores, administrar conteúdo institucional, divulgar atividades e responder a contatos iniciados pela própria pessoa.',
          'Conforme a finalidade e o contexto, o tratamento poderá se apoiar no cumprimento de obrigação legal ou regulatória, em procedimentos solicitados pelo titular, no legítimo interesse compatível com seus direitos e expectativas ou no consentimento, quando aplicável.'
        ]
      },
      {
        title: '7. Armazenamento, cookies e compartilhamento',
        paragraphs: [
          'O site usa armazenamento local do navegador para preferências de acessibilidade e, na área administrativa, para token de sessão, nome de usuário e informações institucionais de compatibilidade. Você pode apagar esses dados nas configurações do navegador; remover o token pode encerrar a sessão administrativa. O código atual do site não define cookies próprios nem ferramentas próprias de analytics ou publicidade comportamental.',
          'Dados administrativos e conteúdo institucional podem ser enviados ao backend e ao banco de dados configurados para operar o site. Prestadores de hospedagem, infraestrutura, banco de dados e armazenamento de imagens poderão tratar dados necessários à prestação desses serviços. O site carrega fontes do Google Fonts e pode exibir imagens hospedadas por terceiros; o carregamento pode transmitir dados técnicos de conexão a esses fornecedores.',
          'Ao abrir o WhatsApp ou um aplicativo bancário, o tratamento realizado por esses serviços segue também as políticas dos próprios fornecedores. A Associação deve confirmar os fornecedores e os locais de armazenamento efetivamente utilizados, inclusive eventual transferência internacional de dados.'
        ]
      },
      {
        title: '8. Retenção e eliminação',
        paragraphs: [
          'Os dados são mantidos pelo período necessário às finalidades informadas e ao cumprimento de obrigações legais, regulatórias ou de exercício regular de direitos. Dados de administradores devem ser revistos quando o acesso deixar de ser necessário. Conteúdos institucionais permanecem publicados enquanto forem pertinentes e houver autorização ou outra base legal. Registros técnicos podem seguir os prazos da infraestrutura contratada.'
        ]
      },
      {
        title: '9. Seus direitos',
        paragraphs: [
          'Nos termos da LGPD, você pode solicitar confirmação da existência de tratamento, acesso, correção, anonimização, bloqueio ou eliminação nas hipóteses legais, informação sobre compartilhamentos, portabilidade quando aplicável, informação sobre a possibilidade de negar consentimento e suas consequências, revogação do consentimento e oposição ao tratamento nos casos previstos em lei.',
          `Para exercer seus direitos, escreva para ${EMAIL} e identifique sua solicitação. A Associação poderá pedir informações proporcionais para confirmar sua identidade e proteger os dados contra acesso indevido. Também é possível apresentar petição à Autoridade Nacional de Proteção de Dados, conforme a legislação aplicável.`
        ]
      },
      {
        title: '10. Segurança e proteção de crianças e adolescentes',
        paragraphs: [
          'A Associação busca adotar medidas técnicas e administrativas adequadas para proteger os dados contra acessos não autorizados e situações acidentais ou ilícitas. Nenhum sistema conectado à internet oferece segurança absoluta. Em caso de incidente que possa gerar risco ou dano relevante, a Associação avaliará as medidas e comunicações exigidas pela legislação.',
          'O site não é direcionado à coleta de dados de crianças. A publicação de imagens ou informações de crianças e adolescentes deve observar o melhor interesse e as autorizações necessárias. Pais e responsáveis podem encaminhar dúvidas ou solicitações ao canal de privacidade.'
        ]
      },
      {
        title: '11. Atualizações e contato',
        paragraphs: [
          `Esta Política pode ser atualizada para refletir mudanças no site, nos fornecedores ou na legislação. A versão vigente será publicada nesta página. Para dúvidas ou solicitações sobre dados pessoais, escreva para ${EMAIL}.`
        ]
      },
      {
        title: '12. Dados cadastrados nos módulos administrativos',
        paragraphs: ['O painel permite cadastrar, consultar, alterar e excluir informações institucionais e conteúdo do site. Quando um campo identificar uma pessoa natural, ele será tratado como dado pessoal. Os módulos podem conter:'],
        bullets: [
          'Ações e atividades: título, dia da semana, horários, local, responsável, imagem, descrição curta e orientações.',
          'Eventos: título, descrição, data, horário, local, destaque e situação do evento.',
          'Álbuns e fotos: título, descrição e data do álbum; arquivo ou endereço da imagem, álbum relacionado, indicação de capa e data de envio.',
          'Patrocinadores e parceiros: nome, logotipo, categoria, site, descrição e situação de exibição.',
          'Depoimentos: nome, papel ou vínculo, fotografia e texto do depoimento.',
          'Informações institucionais: nome, subtítulo, missão, endereço, e-mail, telefone, chave PIX e ano de início das atividades.',
          'Administradores: nome de usuário, CPF, e-mail, senha protegida por hash e dados técnicos de recuperação de senha, como token protegido por hash, validade e indicação de uso.'
        ]
      }
    ]
  }
};

export default function LegalPage({ type = 'terms', onNavigate }) {
  const document = documents[type] || documents.terms;

  return (
    <div className="legal-page container">
      <header className="legal-page-header">
        <span className="section-tag">Informações legais</span>
        <h1 className="legal-page-title">{document.title}</h1>
        <p className="legal-page-intro">{document.intro}</p>
        <p className="legal-page-meta">
          Associação Comunitária Qualidade de Vida · Tabuleiro do Norte, CE
        </p>
        <p className="legal-page-meta">
          Última atualização: {UPDATED_AT} · Contato: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </p>
      </header>

      <div className="legal-page-switcher" aria-label="Documentos legais">
        <button type="button" className={type === 'terms' ? 'is-active' : ''} aria-current={type === 'terms' ? 'page' : undefined} onClick={() => onNavigate('terms')}>
          Termos de Uso
        </button>
        <button type="button" className={type === 'privacy' ? 'is-active' : ''} aria-current={type === 'privacy' ? 'page' : undefined} onClick={() => onNavigate('privacy')}>
          Política de Privacidade
        </button>
      </div>

      <nav className="legal-topic-nav" aria-label={`Tópicos de ${document.title}`}>
        <strong>Nesta página</strong>
        <ul>
          {document.topics.map((topic, index) => (
            <li key={topic.title}><a href={`#legal-topic-${index + 1}`}>{topic.title}</a></li>
          ))}
        </ul>
      </nav>

      <div className="legal-topic-list">
        {document.topics.map((topic, index) => (
          <section className="legal-topic" id={`legal-topic-${index + 1}`} key={topic.title} aria-labelledby={`legal-heading-${index + 1}`}>
            <h2 id={`legal-heading-${index + 1}`}>{topic.title}</h2>
            {topic.paragraphs.map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
            {topic.bullets && <ul>{topic.bullets.map(item => <li key={item}>{item}</li>)}</ul>}
          </section>
        ))}
      </div>
    </div>
  );
}
