const express = require('express');
const cors = require('cors');
const path = require('path');
const Parser = require('rss-parser');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const parser = new Parser({
  customFields: {
    item: [
      ['dc:creator', 'creator'],
      ['content:encoded', 'contentEncoded']
    ]
  }
});

// Cache state
let jobsCache = {
  data: [],
  lastUpdated: null,
  isFetching: false
};

const CACHE_DURATION_MS = 30 * 60 * 1000; // 30 minutes

// Helper to normalize categories based on job title, category text, or tags
function normalizeCategory(title = '', tags = [], categoryText = '') {
  const searchStr = `${title} ${categoryText} ${tags.join(' ')}`.toLowerCase();

  const hasWord = (word) => new RegExp(`\\b${word}\\b`, 'i').test(searchStr);

  if (
    // General terms
    searchStr.includes('software') ||
    searchStr.includes('developer') ||
    searchStr.includes('engineer') ||
    searchStr.includes('programming') ||
    searchStr.includes('backend') ||
    searchStr.includes('frontend') ||
    searchStr.includes('full stack') ||
    searchStr.includes('fullstack') ||
    searchStr.includes('full-stack') ||
    searchStr.includes('devops') ||
    searchStr.includes('sysadmin') ||
    searchStr.includes('infrastructure') ||
    searchStr.includes('data science') ||
    searchStr.includes('data analyst') ||
    searchStr.includes('data engineer') ||
    searchStr.includes('testing') ||
    searchStr.includes('security') ||
    searchStr.includes('cybersecurity') ||
    searchStr.includes('web3') ||
    searchStr.includes('blockchain') ||
    
    // Languages (Safe terms)
    searchStr.includes('python') ||
    searchStr.includes('golang') ||
    searchStr.includes('typescript') ||
    searchStr.includes('javascript') ||
    searchStr.includes('node.js') ||
    searchStr.includes('nodejs') ||
    searchStr.includes('rust') ||
    searchStr.includes('kotlin') ||
    searchStr.includes('swift') ||
    searchStr.includes('ruby') ||
    searchStr.includes('c++') ||
    searchStr.includes('c#') ||
    searchStr.includes('scala') ||
    searchStr.includes('java') ||
    searchStr.includes('angular') ||
    searchStr.includes('react') ||
    searchStr.includes('.net') ||
    
    // Languages (Short/Ambiguous terms - Regex bounds required)
    hasWord('go') ||
    hasWord('php') ||
    hasWord('c') ||
    
    // Frontend / Frameworks
    searchStr.includes('vue') ||
    searchStr.includes('next.js') ||
    searchStr.includes('nextjs') ||
    searchStr.includes('svelte') ||
    searchStr.includes('html') ||
    searchStr.includes('css') ||
    searchStr.includes('redux') ||
    searchStr.includes('graphql') ||
    
    // Backend / Architecture
    searchStr.includes('microservices') ||
    searchStr.includes('rest api') ||
    searchStr.includes('distributed systems') ||
    searchStr.includes('system design') ||
    searchStr.includes('spring boot') ||
    searchStr.includes('django') ||
    searchStr.includes('flask') ||
    searchStr.includes('express') ||
    searchStr.includes('.net core') ||
    searchStr.includes('serverless') ||
    
    // Data / ML (Safe terms)
    searchStr.includes('machine learning') ||
    searchStr.includes('ml engineer') ||
    searchStr.includes('ai engineer') ||
    searchStr.includes('deep learning') ||
    searchStr.includes('data pipeline') ||
    searchStr.includes('etl') ||
    searchStr.includes('spark') ||
    searchStr.includes('airflow') ||
    searchStr.includes('data warehouse') ||
    searchStr.includes('analytics') ||
    
    // Data / ML (Short terms - Regex bounds required)
    hasWord('nlp') ||
    hasWord('llm') ||
    hasWord('ml') ||
    hasWord('ai') ||
    
    // Cloud / Infra (Safe terms)
    searchStr.includes('azure') ||
    searchStr.includes('cloud engineer') ||
    searchStr.includes('kubernetes') ||
    searchStr.includes('docker') ||
    searchStr.includes('terraform') ||
    searchStr.includes('ci/cd') ||
    searchStr.includes('site reliability') ||
    searchStr.includes('platform engineer') ||
    searchStr.includes('networking') ||
    
    // Cloud / Infra (Short terms - Regex bounds required)
    hasWord('aws') ||
    hasWord('gcp') ||
    hasWord('sre') ||
    
    // Databases (Safe terms)
    searchStr.includes('postgresql') ||
    searchStr.includes('postgres') ||
    searchStr.includes('mysql') ||
    searchStr.includes('mongodb') ||
    searchStr.includes('nosql') ||
    searchStr.includes('redis') ||
    searchStr.includes('database administrator') ||
    searchStr.includes('elasticsearch') ||
    searchStr.includes('kafka') ||
    
    // Databases (Short terms - Regex bounds required)
    hasWord('dba') ||
    hasWord('sql') ||
    hasWord('api') ||
    
    // Mobile
    searchStr.includes('ios developer') ||
    searchStr.includes('android developer') ||
    searchStr.includes('react native') ||
    searchStr.includes('flutter') ||
    searchStr.includes('mobile engineer') ||
    
    // QA / Security (Safe terms)
    searchStr.includes('quality assurance') ||
    searchStr.includes('automation testing') ||
    searchStr.includes('selenium') ||
    searchStr.includes('penetration testing') ||
    searchStr.includes('pentest') ||
    searchStr.includes('application security') ||
    searchStr.includes('appsec') ||
    
    // QA / Security (Short terms - Regex bounds required)
    hasWord('qa') ||
    
    // Roles / Seniority (Safe terms)
    searchStr.includes('software engineer') ||
    searchStr.includes('senior engineer') ||
    searchStr.includes('staff engineer') ||
    searchStr.includes('principal engineer') ||
    searchStr.includes('tech lead') ||
    searchStr.includes('engineering manager') ||
    searchStr.includes('solutions architect') ||
    searchStr.includes('technical architect') ||
    
    // Roles / Seniority (Short terms - Regex bounds required)
    hasWord('swe')
  ) {
    return 'Engineering';
  }

  if (
    searchStr.includes('design') ||
    searchStr.includes('ux') ||
    searchStr.includes('ui') ||
    searchStr.includes('creative') ||
    searchStr.includes('illustrator') ||
    searchStr.includes('graphic')
  ) {
    return 'Design';
  }

  if (
    searchStr.includes('product manager') ||
    searchStr.includes('product management') ||
    searchStr.includes('product owner') ||
    searchStr.includes('project manager') ||
    searchStr.includes('scrum master')
  ) {
    return 'Product';
  }

  if (
    searchStr.includes('marketing') ||
    searchStr.includes('seo') ||
    searchStr.includes('growth') ||
    searchStr.includes('copywrit') ||
    searchStr.includes('content writer') ||
    searchStr.includes('social media')
  ) {
    return 'Marketing';
  }

  if (
    searchStr.includes('sales') ||
    searchStr.includes('business development') ||
    searchStr.includes('account executive') ||
    searchStr.includes('sales representative')
  ) {
    return 'Sales';
  }

  if (
    searchStr.includes('support') ||
    searchStr.includes('customer success') ||
    searchStr.includes('customer service') ||
    searchStr.includes('operations') ||
    searchStr.includes('help desk')
  ) {
    return 'Customer Support';
  }

  return 'Other';
}

// Helper to normalize Himalayas jobs
function normalizeHimalayasJob(job) {
  // Format salary string if min/max exists
  let salaryStr = '';
  if (job.minSalary || job.maxSalary) {
    const currency = job.currency || 'USD';
    const minStr = job.minSalary ? `${job.minSalary.toLocaleString()}` : '';
    const maxStr = job.maxSalary ? `${job.maxSalary.toLocaleString()}` : '';
    if (minStr && maxStr) {
      salaryStr = `${currency} ${minStr} - ${maxStr}`;
    } else if (minStr) {
      salaryStr = `${currency} ${minStr}+`;
    } else if (maxStr) {
      salaryStr = `${currency} up to ${maxStr}`;
    }
  }

  const companyName = job.companyName || 'Unknown Company';
  const companyLogo = job.companyLogo || '';

  // Use last part of URL or fallback
  const jobId = job.guid ? encodeURIComponent(job.guid.split('/').pop() || job.guid) : Math.random().toString(36).substring(7);

  const locationRestrictions = Array.isArray(job.locationRestrictions) && job.locationRestrictions.length > 0
    ? job.locationRestrictions.join(', ')
    : 'Remote';

  const seniority = Array.isArray(job.seniority) ? job.seniority : [];

  return {
    id: `him-${jobId}`,
    title: job.title || 'Untitled Role',
    company: companyName,
    company_logo: companyLogo,
    url: job.applicationLink || '',
    category: normalizeCategory(job.title, seniority, job.employmentType || ''),
    tags: [job.employmentType, ...seniority].filter(Boolean),
    published_at: job.pubDate ? new Date(job.pubDate * 1000).toISOString() : new Date().toISOString(),
    description: job.description || 'No description provided.',
    location: locationRestrictions,
    salary: salaryStr,
    source: 'Himalayas'
  };
}

// 1. Fetch Himalayas Jobs
// 1. Fetch Himalayas Jobs (Offset 0 and 100 in parallel to get 200 jobs)
async function fetchHimalayasJobs() {
  try {
    const [res1, res2] = await Promise.all([
      fetch('https://himalayas.app/jobs/api?limit=100&offset=0', { headers: { 'User-Agent': 'JobSphere-Aggregator/1.0' } }),
      fetch('https://himalayas.app/jobs/api?limit=100&offset=100', { headers: { 'User-Agent': 'JobSphere-Aggregator/1.0' } })
    ]);

    const [json1, json2] = await Promise.all([
      res1.ok ? res1.json() : { jobs: [] },
      res2.ok ? res2.json() : { jobs: [] }
    ]);

    const jobs1 = Array.isArray(json1.jobs) ? json1.jobs : [];
    const jobs2 = Array.isArray(json2.jobs) ? json2.jobs : [];
    const combined = [...jobs1, ...jobs2];

    return combined.map(normalizeHimalayasJob);
  } catch (error) {
    console.error('Failed fetching Himalayas jobs:', error.message);
    return [];
  }
}

// 2. Fetch Remotive Jobs (Increased limit to 150)
async function fetchRemotiveJobs() {
  try {
    const res = await fetch('https://remotive.com/api/remote-jobs?limit=150', {
      headers: { 'User-Agent': 'JobSphere-Aggregator/1.0' }
    });
    if (!res.ok) throw new Error(`Remotive status ${res.status}`);
    const json = await res.json();
    if (!json || !Array.isArray(json.jobs)) return [];

    return json.jobs.map(job => {
      const tags = Array.isArray(job.tags) ? job.tags : [];
      return {
        id: `rem-${job.id}`,
        title: job.title || 'Untitled Role',
        company: job.company_name || 'Unknown Company',
        company_logo: job.company_logo || '',
        url: job.url || '',
        category: normalizeCategory(job.title, tags, job.category || ''),
        tags: [job.job_type, ...tags].filter(Boolean).map(t => t.replace('_', ' ')),
        published_at: job.publication_date ? new Date(job.publication_date).toISOString() : new Date().toISOString(),
        description: job.description || 'No description provided.',
        location: job.candidate_required_location || 'Remote',
        salary: job.salary || '',
        source: 'Remotive'
      };
    });
  } catch (error) {
    console.error('Failed fetching Remotive jobs:', error.message);
    return [];
  }
}

// 3. Fetch We Work Remotely Jobs (Parallel RSS feeds: programming, design, product)
async function fetchWeWorkRemotelyJobs() {
  const feeds = [
    'https://weworkremotely.com/categories/remote-programming-jobs.rss',
    'https://weworkremotely.com/categories/remote-design-jobs.rss',
    'https://weworkremotely.com/categories/remote-product-jobs.rss'
  ];

  try {
    const results = await Promise.all(
      feeds.map(url => parser.parseURL(url).catch(e => {
        console.error(`WWR feed fail: ${url}`, e.message);
        return { items: [] };
      }))
    );

    const combinedItems = [];
    results.forEach(feed => {
      if (feed && Array.isArray(feed.items)) {
        combinedItems.push(...feed.items);
      }
    });

    return combinedItems.map(item => {
      // WWR RSS title is usually formatted as: "Company: Job Title"
      let company = 'Unknown Company';
      let title = item.title || 'Untitled Role';

      if (item.creator) {
        company = item.creator;
      } else if (item.title && item.title.includes(':')) {
        const parts = item.title.split(':');
        company = parts[0].trim();
        title = parts.slice(1).join(':').trim();
      } else if (item.title && item.title.includes(' at ')) {
        const parts = item.title.split(' at ');
        title = parts[0].trim();
        company = parts.slice(1).join(' at ').trim();
      }

      const tags = [];
      if (item.categories) {
        tags.push(...item.categories);
      }

      // Clean up description if needed
      const desc = item.contentEncoded || item.content || item.description || 'No description provided.';

      return {
        id: `wwr-${item.guid || item.link || Math.random().toString()}`,
        title: title,
        company: company,
        company_logo: '', // RSS doesn't reliably contain logo images
        url: item.link || '',
        category: normalizeCategory(title, tags),
        tags: tags.slice(0, 4),
        published_at: item.pubDate || item.isoDate ? new Date(item.pubDate || item.isoDate).toISOString() : new Date().toISOString(),
        description: desc,
        location: 'Remote',
        salary: '', // WWR RSS does not include structured salary info
        source: 'We Work Remotely'
      };
    });
  } catch (error) {
    console.error('Failed fetching We Work Remotely jobs:', error.message);
    return [];
  }
}

// 2.5 Fetch RemoteOK Jobs
async function fetchRemoteOKJobs() {
  try {
    const res = await fetch('https://remoteok.com/api', {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36' }
    });
    if (!res.ok) throw new Error(`RemoteOK status ${res.status}`);
    const json = await res.json();
    if (!json || !Array.isArray(json) || json.length <= 1) return [];

    // RemoteOK returns legal/info as first item, slice it out
    const jobs = json.slice(1);

    return jobs.map(job => {
      let salaryStr = '';
      if (job.salary_min || job.salary_max) {
        if (job.salary_min && job.salary_max) {
          salaryStr = `USD ${job.salary_min.toLocaleString()} - ${job.salary_max.toLocaleString()}`;
        } else if (job.salary_min) {
          salaryStr = `USD ${job.salary_min.toLocaleString()}+`;
        }
      }

      const tags = Array.isArray(job.tags) ? job.tags : [];
      return {
        id: `rok-${job.id}`,
        title: job.position || 'Untitled Role',
        company: job.company || 'Unknown Company',
        company_logo: job.company_logo || job.logo || '',
        url: job.apply_url || job.url || '',
        category: normalizeCategory(job.position, tags, job.description || ''),
        tags: tags.slice(0, 4),
        published_at: job.date ? new Date(job.date).toISOString() : new Date().toISOString(),
        description: job.description || 'No description provided.',
        location: job.location || 'Remote',
        salary: salaryStr,
        source: 'RemoteOK'
      };
    });
  } catch (error) {
    console.error('Failed fetching RemoteOK jobs:', error.message);
    return [];
  }
}

// Aggregation logic
async function updateJobsCache() {
  if (jobsCache.isFetching) return;
  jobsCache.isFetching = true;
  console.log('Refreshing jobs cache from sources...');

  try {
    // Run all fetches in parallel
    const [himalayas, remotive, wwr, remoteok] = await Promise.all([
      fetchHimalayasJobs(),
      fetchRemotiveJobs(),
      fetchWeWorkRemotelyJobs(),
      fetchRemoteOKJobs()
    ]);

    const combined = [...himalayas, ...remotive, ...wwr, ...remoteok];

    // Filter for technology fields only (Engineering, Design, Product)
    const techCategories = ['Engineering', 'Design', 'Product'];
    const techJobs = combined.filter(job => techCategories.includes(job.category));

    // De-duplicate by title + company (case insensitive) and sort by date descending
    const seen = new Set();
    const uniqueJobs = [];

    techJobs.forEach(job => {
      const key = `${job.title.toLowerCase().trim()}|${job.company.toLowerCase().trim()}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueJobs.push(job);
      }
    });

    // Sort jobs by publication date (newest first)
    uniqueJobs.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

    jobsCache.data = uniqueJobs;
    jobsCache.lastUpdated = new Date();
    console.log(`Cache updated with ${uniqueJobs.length} jobs.`);
  } catch (error) {
    console.error('Failed to update jobs cache:', error);
  } finally {
    jobsCache.isFetching = false;
  }
}

// Cache for search queries (lives for 10 minutes)
const searchCache = new Map();

// Helper to fetch live search from Himalayas API
async function fetchHimalayasSearchJobs(query) {
  try {
    const res = await fetch(`https://himalayas.app/jobs/api/search?q=${encodeURIComponent(query)}&limit=50`, {
      headers: { 'User-Agent': 'JobSphere-Aggregator/1.0' }
    });
    if (!res.ok) throw new Error(`Himalayas search status ${res.status}`);
    const json = await res.json();
    if (!json || !Array.isArray(json.jobs)) return [];

    return json.jobs.map(normalizeHimalayasJob);
  } catch (error) {
    console.error('Failed fetching Himalayas search jobs:', error.message);
    return [];
  }
}

// API Route for Jobs
app.get('/api/jobs', async (req, res) => {
  const query = req.query.q ? req.query.q.trim() : '';
  const now = new Date();

  // A. Live Search branch
  if (query) {
    const cacheKey = query.toLowerCase();

    // Check search query cache
    if (searchCache.has(cacheKey)) {
      const cached = searchCache.get(cacheKey);
      if ((now - cached.timestamp) < 10 * 60 * 1000) { // 10 minutes cache
        console.log(`Serving search results for "${query}" from searchCache`);
        return res.json({
          jobs: cached.data,
          lastUpdated: cached.timestamp,
          isFresh: true,
          isSearch: true
        });
      }
    }

    try {
      console.log(`Fetching live API search results for: "${query}"`);
      // Fetch live Himalayas search in parallel with full Remotive/WWR dumps to filter locally
      const [himSearch, remAll, wwrAll, rokAll] = await Promise.all([
        fetchHimalayasSearchJobs(query),
        fetchRemotiveJobs(),
        fetchWeWorkRemotelyJobs(),
        fetchRemoteOKJobs()
      ]);

      const queryLower = query.toLowerCase();

      // Filter Remotive and WWR and RemoteOK locally
      const filteredRem = remAll.filter(job =>
        job.title.toLowerCase().includes(queryLower) ||
        job.company.toLowerCase().includes(queryLower) ||
        job.description.toLowerCase().includes(queryLower) ||
        (job.tags || []).some(t => t.toLowerCase().includes(queryLower))
      );

      const filteredWwr = wwrAll.filter(job =>
        job.title.toLowerCase().includes(queryLower) ||
        job.company.toLowerCase().includes(queryLower) ||
        job.description.toLowerCase().includes(queryLower) ||
        (job.tags || []).some(t => t.toLowerCase().includes(queryLower))
      );

      const filteredRok = rokAll.filter(job =>
        job.title.toLowerCase().includes(queryLower) ||
        job.company.toLowerCase().includes(queryLower) ||
        job.description.toLowerCase().includes(queryLower) ||
        (job.tags || []).some(t => t.toLowerCase().includes(queryLower))
      );

      const combined = [...himSearch, ...filteredRem, ...filteredWwr, ...filteredRok];

      // Filter for technology fields only (Engineering, Design, Product)
      const techCategories = ['Engineering', 'Design', 'Product'];
      const techJobs = combined.filter(job => techCategories.includes(job.category));

      // Deduplicate
      const seen = new Set();
      const uniqueJobs = [];

      techJobs.forEach(job => {
        const key = `${job.title.toLowerCase().trim()}|${job.company.toLowerCase().trim()}`;
        if (!seen.has(key)) {
          seen.add(key);
          uniqueJobs.push(job);
        }
      });

      // Sort newest first
      uniqueJobs.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

      // Save search in query cache
      searchCache.set(cacheKey, {
        data: uniqueJobs,
        timestamp: now
      });

      return res.json({
        jobs: uniqueJobs,
        lastUpdated: now,
        isFresh: true,
        isSearch: true
      });
    } catch (error) {
      console.error(`Search error for "${query}":`, error);
      return res.status(500).json({ error: 'Failed aggregating search results' });
    }
  }

  // B. Default SWR Home Feed branch
  // 1. Initial Cache load (if empty)
  if (jobsCache.data.length === 0) {
    await updateJobsCache();
    return res.json({
      jobs: jobsCache.data,
      lastUpdated: jobsCache.lastUpdated,
      isFresh: true
    });
  }

  // 2. Stale-While-Revalidate check
  const isStale = !jobsCache.lastUpdated || (now - jobsCache.lastUpdated) > CACHE_DURATION_MS;

  if (isStale && !jobsCache.isFetching) {
    // Trigger background cache update, do not wait for it
    updateJobsCache();
    return res.json({
      jobs: jobsCache.data,
      lastUpdated: jobsCache.lastUpdated,
      isFresh: false,
      revalidating: true
    });
  }

  // 3. Fresh Cache serve
  return res.json({
    jobs: jobsCache.data,
    lastUpdated: jobsCache.lastUpdated,
    isFresh: true
  });
});

// Fallback to SPA index.html for unknown routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`JobSphere backend running on http://localhost:${PORT}`);
});
