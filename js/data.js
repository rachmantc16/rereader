/**
 * ReReader — static demo feed data
 * No functions, no network calls. Pure data module.
 */

export const DEMO_FEEDS = Object.freeze([
  {
    id: 'feed-tech',
    title: 'The Stack',
    url: 'https://thestack.example/rss',
    articles: [
      {
        id: 'tech-001',
        feedId: 'feed-tech',
        title: 'The Quiet Comeback of Static Sites',
        date: '2024-10-28',
        url: 'https://thestack.example/static-sites-comeback',
        body: `<p>For a few years in the late 2010s, every new web project seemed to begin with a decision about which JavaScript framework to use. Single-page applications were the default, server-side rendering was the progressive enhancement, and the idea of shipping plain HTML felt almost embarrassing.</p>
<p>That mood has shifted. A new generation of tools — and a renewed interest in older ones — has made static sites not just viable but fashionable again. Netlify's growth, the success of Astro, and the persistent reliability of plain HTML on CDNs have all contributed to a quiet but meaningful reversal.</p>
<p>The underlying reason is simple: a file that never changes can be cached forever, served from anywhere, and read by any browser ever made. When the goal is to publish words and pictures, the machinery of a React app adds complexity without adding capability.</p>
<p>None of this means SPAs are dead. Apps with real interactivity — dashboards, editors, collaboration tools — still benefit from a component model. The shift is simply that the question "do I actually need a framework here?" is being asked more often, and answered more honestly.</p>`
      },
      {
        id: 'tech-002',
        feedId: 'feed-tech',
        title: 'What Every Developer Should Know About localStorage',
        date: '2024-10-21',
        url: 'https://thestack.example/localstorage-guide',
        body: `<p><code>localStorage</code> is one of those browser APIs that seems too simple to need explaining. You put a string in, you get a string out. The key expires never. What else is there?</p>
<p>Quite a lot, it turns out. The two things most developers don't anticipate are quota limits and synchronous blocking. Every call to <code>localStorage.setItem</code> blocks the main thread. For small writes this is imperceptible, but if you're serializing hundreds of objects on every keystroke you will eventually notice the stutter.</p>
<p>The other surprise is that <code>localStorage</code> can throw. In private-browsing mode on some browsers, the API is present but writes fail silently or throw <code>SecurityError</code>. Calling <code>localStorage.setItem</code> without a try/catch means your app will crash for a subset of users who have done nothing unusual.</p>
<p>The fix is two lines: wrap your writes in try/catch and fall back to an in-memory store. Your app then degrades gracefully — state isn't persisted across tabs or refreshes, but nothing breaks. That's the right trade-off for data that isn't critical.</p>`
      },
      {
        id: 'tech-003',
        feedId: 'feed-tech',
        title: 'ES Modules Are Finally Just Normal',
        date: '2024-10-14',
        url: 'https://thestack.example/es-modules-normal',
        body: `<p>It took a decade, but ES modules — the <code>import</code> and <code>export</code> syntax that JavaScript borrowed from earlier module systems — are now genuinely boring. Boring in the best sense: they work, browsers support them natively, Node.js supports them, and you don't need to explain them to anyone who has started programming in the last three years.</p>
<p>The journey was bumpy. CommonJS had a head start and a large ecosystem. The early browser support for ES modules required flags and had edge cases. Bundlers added their own module formats. For a while it felt like the ecosystem might fragment permanently.</p>
<p>What saved it was patience and browser vendors not giving up. Chrome, Firefox, and Safari all shipped ES module support in 2017–2018. Node.js took longer — the <code>.mjs</code> file extension, the <code>"type": "module"</code> field — but got there. Today you can write <code>&lt;script type="module"&gt;</code> in an HTML file and have clean, importable code without touching a bundler.</p>
<p>For small projects, this matters a lot. The overhead of a build pipeline is real: configuration files, dependency resolution, source maps, watch modes. When a project is small enough to live in five files, eliminating that overhead is a genuine win.</p>`
      },
      {
        id: 'tech-004',
        feedId: 'feed-tech',
        title: 'The Case for Boring Technology in 2024',
        date: '2024-10-07',
        url: 'https://thestack.example/boring-tech',
        body: `<p>Dan McKinley's "choose boring technology" talk from 2015 has aged well. The core argument — that every new technology you adopt is a liability as well as an asset, and that well-understood tools have a track record you can reason about — holds up better now than it did when he gave it.</p>
<p>The incentives in software engineering still push toward novelty. Conference talks about mature technology don't get submitted. Blog posts about using the same database you used five years ago don't go viral. The social rewards accrue to people building with new things, regardless of whether those things were the right choice.</p>
<p>There are real cases for new technology: when the old solution genuinely doesn't fit, when performance requirements have changed, when security vulnerabilities accumulate. But those cases are less common than the rate of adoption suggests.</p>
<p>A team that ships on time using PostgreSQL, server-rendered HTML, and a simple task queue is not being unambitious. They're being professional. The goal was never to use interesting tools; it was to build something useful.</p>`
      }
    ]
  },
  {
    id: 'feed-science',
    title: 'Science Brief',
    url: 'https://sciencebrief.example/feed',
    articles: [
      {
        id: 'sci-001',
        feedId: 'feed-science',
        title: 'The Antarctic Ice Sheet Is Telling Us Something New',
        date: '2024-10-27',
        url: 'https://sciencebrief.example/antarctic-ice-sheet',
        body: `<p>Researchers studying the West Antarctic Ice Sheet have published new data suggesting that the rate of ice loss in key glaciers has accelerated over the past three years. The findings, based on satellite altimetry measurements, show that some outlet glaciers are flowing faster than models predicted even under pessimistic scenarios.</p>
<p>The mechanism appears to involve warm ocean water reaching the base of ice shelves through submarine channels. When ice shelves thin from below, they lose their ability to buttress the land ice behind them. The land ice then flows more freely to the sea, raising global sea levels.</p>
<p>What makes this study notable is not the existence of the effect — that was already established — but the speed at which it's progressing. Earlier projections placed some of these changes in the second half of the century. The new data suggests the timeline is compressed.</p>
<p>Sea level rise projections are notoriously difficult to bound from above, because ice sheet dynamics involve instabilities that, once triggered, can proceed faster than linear models imply. The science community is now actively debating whether the threshold for such an instability in West Antarctica has already been crossed.</p>`
      },
      {
        id: 'sci-002',
        feedId: 'feed-science',
        title: 'Bacteria That Breathe Electricity',
        date: '2024-10-20',
        url: 'https://sciencebrief.example/electrogenic-bacteria',
        body: `<p>Deep in marine sediments where oxygen cannot reach, bacteria have evolved an unusual metabolism: they transfer electrons directly to mineral surfaces or to other cells. The process, known as extracellular electron transfer, has been studied for two decades, but new research is revealing the molecular machinery in greater detail than before.</p>
<p>The key players are proteins called outer-membrane cytochromes. These proteins span the cell membrane and can donate electrons to whatever electron acceptor is available — iron oxides, sulfur compounds, even synthetic electrodes. This is the basis of microbial fuel cells, which generate small amounts of electricity from organic matter in wastewater.</p>
<p>Recent crystallography work has resolved the three-dimensional structure of some of these proteins at near-atomic resolution. The structures reveal chains of iron atoms that act as quantum-mechanical wires, threading electrons from the inside of the cell to its surface at biologically relevant speeds.</p>
<p>Applied interest is real: understanding these proteins could improve microbial fuel cells, bioremediation of contaminated sediments, and even novel biosensors. But for many researchers the draw is simply the strangeness of the biology — life finding a way to metabolize in the absence of the chemical gradients we usually associate with energy.</p>`
      },
      {
        id: 'sci-003',
        feedId: 'feed-science',
        title: 'What Octopus Cognition Tells Us About Intelligence',
        date: '2024-10-13',
        url: 'https://sciencebrief.example/octopus-cognition',
        body: `<p>The cephalopod nervous system is a genuinely alien architecture. Where vertebrate brains are centralized — most neurons in one structure — the octopus distributes its roughly 500 million neurons across a central brain and eight semi-autonomous arms. Each arm can process information and generate coordinated movements without direction from the brain.</p>
<p>Recent behavioral experiments have demonstrated problem-solving in octopuses that is difficult to attribute to simple conditioning. Animals navigate novel mazes, use tools (specifically coconut shell halves, which they carry and assemble), and appear to recognize individual humans — discriminating between people wearing identical clothes by facial features alone.</p>
<p>What makes this scientifically interesting is the evolutionary distance. The last common ancestor of octopuses and vertebrates had a nervous system of a few hundred neurons. Intelligence evolved twice, in largely independent lineages, arriving at similar capabilities through completely different implementations.</p>
<p>Neuroscientists are now asking what, if anything, the two systems share. One hypothesis is that the shared feature is modularity — the brain's ability to build complex behavior from interacting specialized subsystems. If that's right, the architecture matters less than the organizational principle above it.</p>`
      },
      {
        id: 'sci-004',
        feedId: 'feed-science',
        title: 'The Surprisingly Useful Science of Failure',
        date: '2024-10-06',
        url: 'https://sciencebrief.example/science-of-failure',
        body: `<p>Engineering has a practice that most other fields envy: failure analysis. When a bridge falls, an aircraft crashes, or a pressure vessel ruptures, investigators reconstruct exactly what happened and why. The findings become part of the design code — constraints that future engineers must respect.</p>
<p>The practice works because physical failures leave evidence. Metal fatigues in ways that reveal load history. Fracture surfaces show whether a crack started from an inclusion, a weld defect, or a surface scratch. The chain of causation can often be reconstructed with high confidence.</p>
<p>Psychological and organizational failures are harder to analyze, but the field of resilience engineering has made progress. Studies of near-misses in aviation, healthcare, and nuclear power consistently find that large failures don't emerge from a single catastrophic decision, but from an accumulation of small deviations that each seemed acceptable at the time.</p>
<p>The implication for organizations is uncomfortable: the safest systems are not those that never fail but those that make failure visible, cheap, and informative. Cultures that punish mistakes drive errors underground, depriving the system of the signal it needs to correct itself.</p>`
      }
    ]
  },
  {
    id: 'feed-culture',
    title: 'Long Reads',
    url: 'https://longreads.example/feed',
    articles: [
      {
        id: 'cult-001',
        feedId: 'feed-culture',
        title: 'The Library That Survived Everything',
        date: '2024-10-26',
        url: 'https://longreads.example/library-survived',
        body: `<p>The Timbuktu manuscripts — roughly 300,000 documents in Arabic and African languages, covering mathematics, astronomy, law, and poetry — were compiled between the 13th and 17th centuries, when Timbuktu was one of the great centers of Islamic scholarship. For centuries they sat in private homes, passed through families as prized possessions, often kept secret.</p>
<p>When Mali's government began digitization efforts in the 1990s, the scale of what had been preserved became apparent. The manuscripts were written on paper and treated with various preservatives; some had survived remarkably intact. Scholars found advanced treatises on optics, treatises on the rights of women under Islamic law, and detailed astronomical tables.</p>
<p>The 2012 jihadist occupation of Timbuktu placed the manuscripts under immediate threat. What followed was a clandestine evacuation — hundreds of thousands of documents moved south to Bamako in footlockers and rice sacks before the occupiers could destroy them. Most survived.</p>
<p>The manuscripts are now partly accessible online, and translation efforts are ongoing. They complicate a narrative about African intellectual history that for too long assumed literacy and scholarly tradition were imported from elsewhere. The evidence was always there, in private hands, waiting to be read.</p>`
      },
      {
        id: 'cult-002',
        feedId: 'feed-culture',
        title: 'On Rereading',
        date: '2024-10-19',
        url: 'https://longreads.example/on-rereading',
        body: `<p>There is a particular pleasure in returning to a book you read twenty years ago and discovering that you have become the reader the book was waiting for. The sentences haven't changed. The characters do the same things in the same order. What's different is you: the experiences you've accumulated, the other books you've read in between, the losses that have made certain passages suddenly unbearable.</p>
<p>Rereading forces you to confront your own development as a reader. I returned to Middlemarch at forty having read it first at twenty-two, in the dutiful way you read canonical novels in an English program. The second time I found myself genuinely absorbed in the chapter where Lydgate and Rosamond's marriage begins to fail — a chapter I had apparently read without understanding anything it was saying.</p>
<p>There is an argument against rereading: the unread pile is so large, the new books so compelling, that returning to old ones is a form of waste. I find this unpersuasive. Reading is not consumption where variety is a virtue. It's more like friendship — deepened by return, not exhausted by it.</p>
<p>The word "rereader" deserves to be its own noun, the way "listener" is different from "hearer." A rereader is someone who has accepted that understanding is iterative, who trusts that a good book contains more than a single visit can retrieve.</p>`
      },
      {
        id: 'cult-003',
        feedId: 'feed-culture',
        title: 'Architecture That Outlives Its Era',
        date: '2024-10-12',
        url: 'https://longreads.example/architecture-longevity',
        body: `<p>The Pantheon in Rome has been in continuous use for nearly two thousand years. It has served as a temple, a church, and now a museum-church hybrid visited by millions of people annually. The dome, poured in a single continuous operation from lightweight volcanic pumice aggregate, remains the largest unreinforced concrete dome in the world. It doesn't leak.</p>
<p>What makes a building survive its era? Not prestige, necessarily — plenty of prestigious buildings have been demolished. Not structural quality alone — good engineering often gets torn down when land values rise. What seems to predict longevity is adaptability: the ability to serve different functions as society changes around the building.</p>
<p>Architects rarely design for adaptability explicitly. The buildings that achieve it tend to do so through generous floor-to-ceiling heights (allowing new uses that require more clearance), structural spans that don't divide the floor plate (allowing reconfiguration), and an absence of specialized infrastructure that becomes useless when the original function disappears.</p>
<p>There is a lesson here for other kinds of design. Systems that last are those that do fewer things but leave room for the unexpected. Specialization is efficient; generality is durable. The Pantheon was not built to become a tourist attraction, but it had the structural properties and the civic weight to absorb that future.</p>`
      },
      {
        id: 'cult-004',
        feedId: 'feed-culture',
        title: 'The Art of the Personal Essay',
        date: '2024-10-05',
        url: 'https://longreads.example/personal-essay-form',
        body: `<p>Montaigne invented the essay in the 1570s more or less by accident. He sat down to write about himself — his habits, his fears, his opinions on cannibalism and experience — and discovered that the form of a person thinking in public was more interesting than any conclusion such thinking might reach. The essay is not an argument; it is an enactment of thought.</p>
<p>The personal essay fell out of fashion for a while in the late twentieth century. The fashion was for journalism that suppressed the journalist — the author's perspective present but invisible, embedded in what details were chosen and what sources were called. The confessional essay, when it appeared, was treated as a lesser genre.</p>
<p>That hierarchy has inverted. Personal essays — particularly in long-form online publications — have become some of the most widely read pieces in serious journalism. Part of this is a cultural shift toward authenticity. Part of it is structural: the personal essay is cheap to produce and self-evident in its value proposition. You are reading about a person. That's enough of a reason.</p>
<p>What hasn't changed is what makes an essay good. The writer must know more than they're saying — must have thought the subject through past the point where the essay begins — so the reader feels a mind at work rather than a person performing. Montaigne figured this out in the first decade. We're still learning it.</p>`
      },
      {
        id: 'cult-005',
        feedId: 'feed-culture',
        title: 'Learning a Language After Forty',
        date: '2024-09-28',
        url: 'https://longreads.example/language-after-forty',
        body: `<p>The neuroscience of adult language learning is more encouraging than the conventional wisdom suggests. Yes, children acquire languages faster. Yes, the critical period for native-like phonology closes in early adolescence. But the picture is not simply that adults are worse learners — in several respects they are better ones.</p>
<p>Adults have larger vocabularies in their first language to map new words against. They understand grammar analytically, which helps with languages that have case systems or grammatical gender. They are better at inference: an adult confronted with an unfamiliar word in a comprehensible sentence can often guess its meaning in ways a child cannot.</p>
<p>What adults lack is immersion and time. A child in a French-speaking household hears French for ten hours a day and has no alternative. An adult studying French after work has a job, a family, and a competing first language that is vastly more efficient for every actual communication task. The comparison is not quite fair.</p>
<p>I started learning Japanese at forty-two. Progress was slow by any objective measure. But the experience of watching a writing system that looked like noise become legible, of parsing sentences I couldn't have understood a year before, was something I had not expected: it felt like growing a new part of my mind.</p>`
      }
    ]
  }
]);
