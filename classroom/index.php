<?php
declare(strict_types=1);

$gcRoot = dirname(__DIR__);
if (!defined('GM_SKIP_INTERNAL_MESH')) define('GM_SKIP_INTERNAL_MESH', true);
$GLOBALS['gm_cite_opts'] = [
    'title' => 'GemsMakers Classroom',
    'anchor' => 'GemsMakers Classroom — 15 hands-on activities',
    'canonical' => 'https://gemsmakers.com/classroom/',
    'theme' => 'light',
    'defer' => true,
];
if (is_file($gcRoot . '/ads-config.php')) require_once $gcRoot . '/ads-config.php';
$gcEmbed = ($_GET['embed'] ?? '') === '1';
if ($gcEmbed && !headers_sent()) header('X-Robots-Tag: noindex, follow');

$gcData = json_decode(file_get_contents(__DIR__ . '/activities.json'), true, 16, JSON_THROW_ON_ERROR);
$gcLessons = $gcData['activities'];
$gcTopics = $gcData['topics'];
$gcWorksheet = $gcLessons[0]['worksheet_url'];
function gcEsc(string $value): string {
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}
function gcAd(): void {
    global $gcEmbed;
    if (!$gcEmbed && function_exists('show_watch_ad')) show_watch_ad();
}
$gcList = [];
foreach ($gcLessons as $gcN => $gcLesson) {
    $gcList[] = [
        '@type' => 'ListItem', 'position' => $gcN + 1, 'item' => [
            '@type' => 'LearningResource', 'name' => $gcLesson['title'], 'inLanguage' => 'en',
            'url' => $gcLesson['lesson_url'], 'description' => $gcLesson['question'],
            'about' => array_map('ucfirst', array_column($gcLesson['steps'], 'category')),
        ],
    ];
}
$gcSchema = [
    '@context' => 'https://schema.org', '@type' => 'CollectionPage', 'name' => 'GemsMakers Classroom',
    'url' => 'https://gemsmakers.com/classroom/', 'inLanguage' => 'en', 'isAccessibleForFree' => true,
    'mainEntity' => ['@type' => 'ItemList', 'numberOfItems' => count($gcList), 'itemListElement' => $gcList],
];
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>15 Free Interactive Classroom Activities | GemsMakers</title>
<meta name="description" content="Explore music, games, space, fashion, science and archaeology in 15 hands-on activities. Try the pulsar lab with a printable worksheet and teacher key.">
<link rel="canonical" href="https://gemsmakers.com/classroom/">
<meta property="og:title" content="GemsMakers Classroom | Which star spins faster?">
<meta property="og:description" content="Compare two stars in ten minutes, then choose another activity from six subjects. Includes a free printable worksheet and teacher key.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://gemsmakers.com/classroom/">
<meta property="og:image" content="https://gemsmakers.com/classroom/pulsars.png">
<meta property="og:image:alt" content="One second of rotation for Vela and Crab shown as two rows of marks">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#101f37">
<link rel="stylesheet" href="classroom.css?v=3">
<script type="application/ld+json"><?= json_encode($gcSchema, JSON_UNESCAPED_SLASHES | JSON_HEX_TAG) ?></script>
<script src="classroom.js?v=2" defer></script>
</head>
<body>
<div id="gc">
<a class="skip" href="#activities">Skip to activities</a>
<nav aria-label="Classroom" class="wrap mast">
  <a class="brand" href="https://gemsmakers.com/">
    <svg viewBox="0 0 40 40" width="34" height="34" aria-hidden="true"><path fill="#106b62" d="M1 14 11 4h18l10 10-19 23z"/><path fill="#5de0b6" d="M11 4h18l-9 10z"/><path fill="#f5b950" d="M1 14h19v23z"/><path fill="#17334a" d="M20 14h19L20 37z"/><path fill="white" opacity=".6" d="M11 4 1 14h19z"/></svg>
    GemsMakers</a>
  <span class="section">Classroom</span>
  <a class="navlink" href="#activities">Activities</a>
  <a class="navlink" href="#teachers">Teacher notes</a>
</nav>
<main>
  <section class="hero" aria-labelledby="rotation-question">
    <div class="wrap scene">
      <div class="intro">
        <p class="label"><span class="sun" aria-hidden="true">✦</span> Music + Space <span aria-hidden="true">/</span> 10 min</p>
        <h1 id="rotation-question">Which star<br>spins <em>faster?</em></h1>
        <p>Each mark shows one turn of a spinning star. Both rows span one second. Look at the pattern and make a prediction.</p>
        <div class="answers" role="group" aria-label="Which star spins faster?" hidden>
          <button type="button" value="vela" aria-pressed="false">Vela</button>
          <button type="button" value="crab" aria-pressed="false">Crab</button>
        </div>
        <p class="feedback" role="status"></p>
      </div>
      <figure class="scope">
        <figcaption><span>Rotation study</span><span>01 / 15</span></figcaption>
        <svg class="pulse" viewBox="0 0 460 246" role="img" aria-labelledby="chart-title chart-desc">
          <title id="chart-title">Vela and Crab over the same second</title>
          <desc id="chart-desc">Vela makes about eleven turns while Crab makes about thirty turns.</desc>
          <defs>
            <pattern id="gc-grid" width="21" height="14" patternUnits="userSpaceOnUse" x="20" y="4"><path d="M0 14V0H21" fill="none" stroke="#829ab8" stroke-opacity=".21"/></pattern>
          </defs>
          <rect x="20" y="4" width="420" height="210" fill="url(#gc-grid)"/>
          <?php foreach ([['Vela',11,'#78e2c6'],['Crab',30,'#ffbc70']] as $gcIndex => [$gcStar,$gcTurns,$gcColor]): ?>
          <g transform="translate(20 <?= 31 + 103 * $gcIndex ?>)" fill="<?= $gcColor ?>">
            <text font-size="17" font-weight="650"><?= $gcStar ?></text>
            <path fill="none" stroke="<?= $gcColor ?>" stroke-opacity=".42" d="M0 46H420"/>
            <?php for ($gcI=0; $gcI < $gcTurns; $gcI++): ?>
            <rect x="<?= round(($gcI + 0.5) * 420 / $gcTurns - 2, 2) ?>" y="23" width="4" height="46" rx="2"/>
            <?php endfor; ?>
          </g>
          <?php endforeach; ?>
          <path d="M20 208v6h420v-6" stroke="#a1b4ca" fill="none"/>
          <g fill="#c5d3e5" font-size="13"><text x="20" y="235">0 s</text><text x="230" y="235" text-anchor="middle">0.5 s</text><text x="440" y="235" text-anchor="end">1 s</text></g>
        </svg>
        <p>Rounded to whole turns · no sound needed</p>
      </figure>
      <div class="hero-links">
        <a class="start" href="#music-space">Try the lab <span aria-hidden="true">↓</span></a>
        <a class="paper" href="<?= gcEsc($gcWorksheet) ?>">Worksheet &amp; key <span>PDF ↗</span></a>
      </div>
    </div>
  </section>
  <?php gcAd(); ?>
  <section id="activities" class="wrap library" aria-labelledby="library-title">
    <p class="label">Activity library</p>
    <h2 id="library-title">What do you want to explore?</h2>
    <p class="lead">Choose one or two subjects. Open both links in an activity, then compare what you noticed.</p>
    <div class="filters" hidden>
      <?php foreach (['First subject','Second subject'] as $gcK => $gcLabel): ?>
      <label><?= $gcLabel ?>
        <select id="subject-<?= $gcK ?>">
          <option value="">Any subject</option>
          <?php foreach ($gcTopics as $gcTopic => $gcLink): ?>
          <option value="<?= gcEsc($gcTopic) ?>"><?= gcEsc(ucfirst($gcTopic)) ?></option>
          <?php endforeach; ?>
        </select>
      </label>
      <?php endforeach; ?>
      <button type="button" class="reset">Reset</button>
      <span role="status" class="count"></span>
    </div>
    <div class="lessons">
    <?php foreach ($gcLessons as $gcIndex => $gcLesson):
       $gcPair = array_column($gcLesson['steps'], 'category');
       $gcId = implode('-', $gcPair);
    ?>
    <details id="<?= gcEsc($gcId) ?>" data-subjects="<?= gcEsc(implode(' ', $gcPair)) ?>"<?= $gcIndex === 0 ? ' open' : '' ?>>
      <summary>
        <span class="number"><?= sprintf('%02d', $gcIndex + 1) ?></span>
        <span class="pair"><?php foreach ($gcPair as $gcTopic): ?><span class="<?= gcEsc($gcTopic) ?>"><?= gcEsc(ucfirst($gcTopic)) ?></span><?php endforeach; ?></span>
        <strong><?= gcEsc($gcLesson['title']) ?></strong>
        <span class="toggle" aria-hidden="true"></span>
      </summary>
      <div class="content">
        <ol class="steps">
        <?php foreach ($gcLesson['steps'] as $gcK => $gcStep): ?>
          <li>
            <span class="label">Step <?= $gcK + 1 ?> / <?= gcEsc(ucfirst($gcStep['category'])) ?></span>
            <h3><a href="<?= gcEsc($gcStep['url']) ?>" target="_blank" rel="noopener"><?= gcEsc($gcStep['title']) ?>&nbsp;<span aria-hidden="true">↗</span></a></h3>
            <p><?= gcEsc($gcStep['try_it']) ?></p>
            <?php if ($gcId === 'music-space'): ?>
            <p><?= $gcK === 0 ? 'Start with the volume low, or compare the displayed spin rates in silence.' : 'Choose Crab Pulsar Today. Compare spin-down luminosity at 15 and 30 Hz with the other sliders fixed.' ?></p>
            <?php endif; ?>
          </li>
        <?php endforeach; ?>
        </ol>
        <p class="question"><b>Discuss</b> <?= gcEsc($gcLesson['question']) ?></p>
        <div class="tools">
          <a class="copy" href="<?= gcEsc($gcLesson['lesson_url']) ?>">Activity link</a>
          <button type="button" class="print" hidden>Print activity</button>
          <?php if (isset($gcLesson['worksheet_url'])): ?>
          <a href="<?= gcEsc($gcLesson['worksheet_url']) ?>">Worksheet &amp; answer key (PDF)</a>
          <?php endif; ?>
          <span class="copy-note" role="status"></span>
        </div>
        <div class="print-notes">My observations</div>
      </div>
    </details>
    <?php endforeach; ?>
    </div>
  </section>
  <?php gcAd(); ?>
  <section id="teachers" class="wrap guide" aria-labelledby="notes-title">
    <p class="label">Teacher notes</p>
    <h2 id="notes-title">Run a ten-minute pulsar lab</h2>
    <div class="columns">
      <div><h3>0–3 min · Count the turns</h3><p>A pulsar is a spinning neutron star. A telescope can detect a pulse when a beam sweeps past Earth. We use rounded spin rates here. The player synthesizes the rhythm in your browser.</p></div>
      <div><h3>3–8 min · Test a prediction</h3><p>Ask how much faster Crab rotates than Vela. Divide 30 by 11. Then use the lab to double the spin while holding the magnetic field fixed. In this model, power scales with the fourth power of spin frequency.</p></div>
      <div><h3>8–10 min · Explain the change</h3><p>Crab spins about 2.7 times as fast as Vela. In the separate model experiment, doubling spin multiplies power by 16. Ask why these answers describe different comparisons.</p></div>
    </div>
    <p>For a screen-free lesson, print page one of the <a href="<?= gcEsc($gcWorksheet) ?>">student worksheet</a>. Keep page two as your answer key.</p>
    <p>Read more about <a href="https://science.nasa.gov/universe/stars/neutron-stars/pulsars/nasas-fermi-mission-nets-300-gamma-ray-pulsars-and-counting/">how NASA observes pulsars</a> and <a href="https://hdrl.gsfc.nasa.gov/research/sonification/">how scientists turn data into sound</a>.</p>
    <h3>Explore the six collections</h3>
    <div class="subjects"><?php foreach ($gcTopics as $gcTopic => $gcLink): ?><a href="<?= gcEsc($gcLink) ?>"><?= gcEsc(ucfirst($gcTopic)) ?></a><?php endforeach; ?></div>
  </section>
</main>
<footer class="wrap bottom"><strong>GemsMakers Classroom</strong><a href="https://gemsmakers.com/developers.php#mcp">Connect with MCP</a><a href="https://github.com/gemsmakers/gemsmakers-mcp-server">Open source on GitHub</a></footer>
</div>
<?php
if (function_exists('gm_render_embed_cite_box')) gm_render_embed_cite_box();
elseif (is_file($gcRoot . '/embed-widget.php')) {
    $GLOBALS['gm_cite_opts']['defer'] = false;
    require_once $gcRoot . '/embed-widget.php';
}
?>
</body>
</html>
