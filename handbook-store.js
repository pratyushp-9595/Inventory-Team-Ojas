/**
 * ============================================================
 *  TEAM OJAS RACING — SHARED HANDBOOK DATA & CLOUD STORE
 * ============================================================
 *  Unified read/write store used by handbook.html (view) and
 *  handbook-admin.html (admin task & rulebook studio).
 *  Syncs across devices via Supabase 'items' table using
 *  system tags ('__HANDBOOK_TASK__' & '__RULEBOOK_CONFIG__')
 *  with automatic localStorage offline fallback.
 * ============================================================
 */
(function (global) {
  'use strict';

  const DEPARTMENTS = [
    'Vehicle Dynamics',
    'Powertrain',
    'Aerodynamics',
    'Structures',
    'Electrical',
    'Autonomous',
    'Extras'
  ];

  const TASK_SYSTEM_TAG = '__HANDBOOK_TASK__';
  const RULEBOOK_SYSTEM_TAG = '__RULEBOOK_CONFIG__';
  const COMPLETION_SYSTEM_TAG = '__HANDBOOK_COMPLETION__';
  const LOCAL_TASKS_KEY = 'ojas_handbook_tasks_v2';
  const LOCAL_RULEBOOKS_KEY = 'ojas_rulebooks_override';
  const LOCAL_COMPLETIONS_KEY = 'ojas_handbook_completions_v1';

  const DEFAULT_RULEBOOKS = {
    fsg: {
      title: 'FSG Rulebook',
      competition: 'Formula Student Germany',
      season: 'Season 2025 / 2026',
      description: 'Formula Student Germany official technical regulations, EV powertrain tractive safety rules, driverless autonomous systems, and SES structural compliance templates.',
      webpageUrl: 'https://www.formulastudent.de/events/rules/'
    },
    formulaBharat: {
      title: 'Formula Bharat Rulebook',
      competition: 'Formula Bharat Electric',
      season: 'Season 2025 / 2026',
      description: 'Formula Bharat official technical regulations, EV powertrain safety standards, accumulator containment guidelines, and SES structural compliance documentation.',
      webpageUrl: 'https://www.formulabharat.com/downloads/'
    }
  };

  const FALLBACK_TASKS = [
    {
      id: 'fb-vd-1',
      department: 'Vehicle Dynamics',
      task_number: 1,
      title: 'Double Wishbone Suspension Geometry & Roll Center',
      questions: '1. Define the instant center of rotation for front and rear suspension.\n2. How does the roll center migration impact dynamic weight transfer?\n3. Calculate the front roll center height for a track width of 1200mm with 3° camber gain.',
      links: [
        { name: 'Suspension Kinematics Guide', url: 'https://www.racecar-engineering.com/tech-explained/suspension-kinematics/' },
        { name: 'Roll Center Theory (Wiki)', url: 'https://en.wikipedia.org/wiki/Roll_center' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-vd-2',
      department: 'Vehicle Dynamics',
      task_number: 2,
      title: 'Tire Data Analysis & Pacejka Magic Formula',
      questions: '1. Explain the coefficients B, C, D, and E in the Pacejka model.\n2. How do tire inflation pressures affect relaxation length and cornering stiffness?\n3. Derive slip angle curves from TTC (Tire Test Consortium) raw test data.',
      links: [
        { name: 'Milliken Race Car Vehicle Dynamics', url: 'https://www.millikenresearch.com/rcvd.html' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-vd-3',
      department: 'Vehicle Dynamics',
      task_number: 3,
      title: 'Damper Dyno Testing & Frequency Response',
      questions: '1. Differentiate between low-speed damping and high-speed damping for kerb strikes.\n2. Calculate the sprung mass natural frequency for front and rear axles (target: 2.2 Hz - 2.5 Hz).\n3. What is the effect of asymmetric bump/rebound ratio on chassis pitch?',
      links: [
        { name: 'Kaz Technologies Damper Basics', url: 'https://kaztechnologies.com/damper-basics/' }
      ],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-pt-1',
      department: 'Powertrain',
      task_number: 1,
      title: 'Tractive System Inverter Selection & DC Bus Sizing',
      questions: '1. Calculate root-mean-square (RMS) phase current requirements for peak acceleration.\n2. Evaluate DC-link capacitor ripple current rating and thermal degradation.\n3. Verify gate drive isolation voltage rating meets FS rules (> 2x max tractive system voltage).',
      links: [
        { name: 'Sevcon Controller Reference', url: 'https://www.sevcon.com/' },
        { name: 'TI DC-Link Design Whitepaper', url: 'https://www.ti.com/lit/wp/slyy112/slyy112.pdf' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-pt-2',
      department: 'Powertrain',
      task_number: 2,
      title: 'Accumulator Cell Chemistry & Cooling Loop Design',
      questions: '1. Compare pouch cells vs cylindrical 21700 cells in terms of gravimetric energy density.\n2. Design the forced-air or liquid cold plate jacket for 400V 8kWh pack under continuous 120A discharge.\n3. Explain the battery thermal runaway containment compliance per Rule EV 4.5.',
      links: [
        { name: 'Battery University BU-204', url: 'https://batteryuniversity.com/article/bu-204-how-do-lithium-batteries-work' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-pt-3',
      department: 'Powertrain',
      task_number: 3,
      title: 'Planetary vs Spur Gear Reduction Optimization',
      questions: '1. Calculate target total reduction ratio considering motor maximum RPM and vehicle top speed.\n2. Perform AGMA bending and contact stress calculations for pinion and crown gears.\n3. Model driveline backlash and impact on regenerative braking stability.',
      links: [],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-aero-1',
      department: 'Aerodynamics',
      task_number: 1,
      title: 'Multi-Element Front Wing Ground Effect Modeling',
      questions: '1. Explain slot gap and flap overlap optimization for preventing boundary layer separation.\n2. How does ride height variation in pitch and roll affect downforce balance?\n3. Run ANSYS Fluent mesh independence study with k-omega SST turbulence model.',
      links: [
        { name: 'SST k-omega Turbulence Model', url: 'https://www.cfd-online.com/Wiki/SST_k-omega_model' },
        { name: 'SimScale Formula Student Aero', url: 'https://www.simscale.com/blog/aerodynamics-formula-student/' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-aero-2',
      department: 'Aerodynamics',
      task_number: 2,
      title: 'Diffuser Expansion Angle & Venturi Geometry',
      questions: '1. What is the critical diffuser ramp angle before onset of stall?\n2. How do side skirt vortex generators isolate underfloor low pressure from wheel wake?\n3. Calculate ground effect downforce contribution relative to total vehicle aerodynamic package.',
      links: [
        { name: 'Racecar Engineering: Diffusers', url: 'https://www.racecar-engineering.com/articles/f1/diffusers-explained/' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-aero-3',
      department: 'Aerodynamics',
      task_number: 3,
      title: 'Active DRS Wing Actuation & Fail-Safe Mechanism',
      questions: '1. Detail the pneumatic or servo mechanical linkage for DRS flap deployment.\n2. How must the default mechanical spring return guarantee high-downforce position upon power loss (FS Rule EV 3.1)?\n3. Quantify aerodynamic drag reduction percentage and straight-line time delta.',
      links: [],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-ch-1',
      department: 'Structures',
      task_number: 1,
      title: 'Tubular Spaceframe Torsional Rigidity FEA',
      questions: '1. Formulate the boundary conditions and torque couple application for torsional stiffness testing.\n2. What is the target torsional rigidity (Nm/degree) relative to the roll stiffness of suspension?\n3. Perform beam element vs shell element correlation in SolidWorks / ANSYS Mechanical.',
      links: [
        { name: 'FSAE Online Portal', url: 'https://www.fsaeonline.com/' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-ch-2',
      department: 'Structures',
      task_number: 2,
      title: 'Impact Attenuator Structural Testing & SES Validation',
      questions: '1. Review the Structural Equivalency Spreadsheet (SES) requirements for front bulkhead.\n2. Calculate the average and peak deceleration during a 7 m/s impact with a 300kg total test vehicle mass.\n3. Present test coupon crush energy absorption curves.',
      links: [
        { name: 'Formula Bharat Downloads & SES', url: 'https://www.formulabharat.com/downloads/' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-ch-3',
      department: 'Structures',
      task_number: 3,
      title: 'Carbon Fiber Monocoque Laminate Schedule & Sandwich Core',
      questions: '1. Determine the ply layup schedule (0/90, ±45 biaxial) and prepreg cure cycle.\n2. Calculate shear strength of Rohacell / Nomex honeycomb core under 3-point bend test.\n3. Detail hard-point suspension mounting insert pull-out shear strength analysis.',
      links: [],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-el-1',
      department: 'Electrical',
      task_number: 1,
      title: 'BMS (Battery Management System) Voltage & Temp Sensing',
      questions: '1. Explain isolation barrier requirements between high voltage tractive system and low voltage ground.\n2. Configure LTC6811/LTC6813 daisy-chain SPI communications with optocouplers/isoSPI.\n3. How does the BMS trigger the Shutdown Circuit via AMS fault detection?',
      links: [
        { name: 'Analog Devices LTC6811-1 Datasheet', url: 'https://www.analog.com/en/products/ltc6811-1.html' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-el-2',
      department: 'Electrical',
      task_number: 2,
      title: 'Tractive System Pre-Charge & Discharge Circuitry',
      questions: '1. Calculate precharge resistor power rating and thermal mass for 400V bus within 2.0 seconds.\n2. Design the automatic passive/active tractive system discharge circuit (must discharge < 60V in under 5 seconds).\n3. Detail the safety interlock and status LED indicator circuit compliance.',
      links: [
        { name: 'TI Precharge Circuit App Note', url: 'https://www.ti.com/lit/an/slyt734/slyt734.pdf' }
      ],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-el-3',
      department: 'Electrical',
      task_number: 3,
      title: 'CAN Bus Architecture, Baud Rate & Telemetry Sniffing',
      questions: '1. Structure CAN DBC files for wheel speed sensors, throttle APPS, inverter RPM, and cell voltages.\n2. Calculate bus load utilization at 500kbps vs 1Mbps with 20Hz and 100Hz priority nodes.\n3. Configure termination resistors and differential transceiver protection against EMI.',
      links: [
        { name: 'Kvaser CAN Protocol Tutorial', url: 'https://www.kvaser.com/can-protocol-tutorial/' }
      ],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-auto-1',
      department: 'Autonomous',
      task_number: 1,
      title: 'LiDAR & Stereovision Camera Sensor Fusion Pipeline',
      questions: '1. Detail the calibration and spatial extrinsic synchronization between 3D LiDAR point clouds and stereo camera frames.\n2. How are track cones segmented by color (blue, yellow, orange) under extreme sunlight glare?\n3. Calculate pipeline throughput latency requirement to maintain safe vehicle operation up to 60 km/h.',
      links: [
        { name: 'FSG Driverless Rules', url: 'https://www.formulastudent.de/events/rules/' },
        { name: 'Sensor Fusion Overview', url: 'https://en.wikipedia.org/wiki/Sensor_fusion' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-auto-2',
      department: 'Autonomous',
      task_number: 2,
      title: 'Cone-Based FastSLAM & Optimal Trajectory Planning',
      questions: '1. Formulate the Extended Kalman Filter (EKF) state estimation combining wheel encoders, IMU, and cone landmarks.\n2. Compare Delaunay Triangulation vs Voronoi mid-line generation for track layout recovery.\n3. Formulate the receding horizon Model Predictive Control (MPC) problem for steering angle and motor torque limits.',
      links: [
        { name: 'FS Driverless GitHub Topic', url: 'https://github.com/topics/formula-student-driverless' },
        { name: 'SLAM Principles Reference', url: 'https://en.wikipedia.org/wiki/Simultaneous_localization_and_mapping' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-auto-3',
      department: 'Autonomous',
      task_number: 3,
      title: 'Autonomous Emergency Braking (EBS) & Steer-by-Wire Fail-Safe',
      questions: '1. Design the pneumatic emergency brake system (EBS) redundancy with dual solenoid valves per FS Rule T14.\n2. Detail the mechanical watchdog heartbeat and autonomous mission status indicator lamps (ASMS & ASSI).\n3. What are the strict deactivation and shutdown conditions if steering actuation feedback deviates > 5%?',
      links: [],
      photos: [],
      is_unlocked: false
    },
    {
      id: 'fb-ex-1',
      department: 'Extras',
      task_number: 1,
      title: 'Formula Bharat / FSAE Cost Report & BOM Strategy',
      questions: '1. How is the Real Cost table structured according to the latest Cost Understanding regulations?\n2. Document machining and manufacturing process multipliers for custom fabricated suspension bellcranks.\n3. Prepare tooling, fast-turn prototyping, and supplier audit documentation.',
      links: [
        { name: 'FSG Cost & Manufacturing Rules', url: 'https://www.formulastudent.de/events/rules/' }
      ],
      photos: [],
      is_unlocked: true
    },
    {
      id: 'fb-ex-2',
      department: 'Extras',
      task_number: 2,
      title: 'Driver Ergonomics, Pedal Box APPS Calibration & E-Kill Switches',
      questions: '1. Explain dual sensor APPS (Accelerator Pedal Position Sensor) plausibility check rule (<10% deviation).\n2. What are the biomechanical angles for formula cockpit seating per 95th percentile male driver template?\n3. Design mechanical interlock for brake pedal over-travel switch (BOTS).',
      links: [],
      photos: [],
      is_unlocked: false
    }
  ];

  // ── Helper: Resolve Supabase Client Instance ──────────────
  function getSupabase() {
    if (typeof supabaseClient !== 'undefined' && supabaseClient) return supabaseClient;
    if (typeof global.supabaseClient !== 'undefined' && global.supabaseClient) return global.supabaseClient;
    if (typeof global.supabase !== 'undefined' && typeof global.supabase.from === 'function') return global.supabase;
    return null;
  }

  function escapeHtml(str) {
    if (typeof str !== 'string') return String(str || '');
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHttpUrl(raw) {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^https?:\/\//i.test(trimmed)) return trimmed;
    if (/^(javascript|data|vbscript):/i.test(trimmed)) return '#';
    return 'https://' + trimmed;
  }

  function normalizeDepartment(dept) {
    if (!dept || dept === 'Chassis') return 'Structures';
    return DEPARTMENTS.includes(dept) ? dept : dept;
  }

  function deriveLinkLabel(url) {
    let label = String(url || '').replace(/^https?:\/\/(www\.)?/i, '');
    if (label.length > 42) label = label.slice(0, 39) + '...';
    return label || 'Reference Link';
  }

  function normalizeLinks(rawLinks) {
    if (!rawLinks) return [];
    if (Array.isArray(rawLinks)) {
      return rawLinks
        .map(item => {
          if (typeof item === 'string') {
            const url = item.trim();
            return url ? { name: deriveLinkLabel(url), url } : null;
          }
          if (item && item.url) {
            const url = String(item.url).trim();
            const name = String(item.name || '').trim() || deriveLinkLabel(url);
            return url ? { name, url } : null;
          }
          return null;
        })
        .filter(Boolean);
    }

    const str = String(rawLinks).trim();
    if (!str) return [];

    // Check if JSON serialized array
    if (str.startsWith('[')) {
      try {
        const parsed = JSON.parse(str);
        if (Array.isArray(parsed)) return normalizeLinks(parsed);
      } catch (e) {}
    }

    // Legacy newline / comma-separated list
    return str
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(url => ({ name: deriveLinkLabel(url), url }));
  }

  function normalizePhotos(rawPhotos) {
    if (!rawPhotos) return [];
    if (!Array.isArray(rawPhotos)) return [];
    return rawPhotos
      .map((p, idx) => {
        if (typeof p === 'string' && p.trim()) {
          return { id: 'ph_' + idx, name: `Reference Photo ${idx + 1}`, url: p.trim() };
        }
        if (p && p.url) {
          return {
            id: p.id || ('ph_' + idx + '_' + Date.now()),
            name: String(p.name || '').trim() || `Reference Photo ${idx + 1}`,
            url: String(p.url).trim()
          };
        }
        return null;
      })
      .filter(Boolean);
  }

  function normalizeTaskRow(raw) {
    let meta = {};
    if (raw.notes && typeof raw.notes === 'string' && raw.notes.trim().startsWith('{')) {
      try {
        meta = JSON.parse(raw.notes);
      } catch (e) {}
    }

    const department = normalizeDepartment(meta.department || raw.department || raw.subsystem || 'Extras');
    const taskNumber = Number(meta.task_number ?? raw.task_number ?? raw.quantity ?? 1) || 1;
    const title = meta.title || raw.title || raw.name || 'Untitled Task';
    const questions = meta.questions ?? raw.questions ?? '';
    const links = normalizeLinks(meta.links ?? raw.links);
    const photos = normalizePhotos(meta.photos ?? raw.photos);
    const isUnlocked = typeof meta.is_unlocked === 'boolean'
      ? meta.is_unlocked
      : (typeof raw.is_unlocked === 'boolean'
        ? raw.is_unlocked
        : String(raw.status || '').toLowerCase() === 'unlocked');

    return {
      id: raw.id,
      seedKey: raw.condition || meta.seedKey || '',
      department,
      task_number: taskNumber,
      title,
      questions,
      links,
      photos,
      is_unlocked: isUnlocked,
      updated_by: meta.updated_by || raw.updated_by || raw.created_by || 'admin',
      updated_at: meta.updated_at || raw.updated_at || raw.created_at || new Date().toISOString()
    };
  }

  function getDefaultTasks() {
    return FALLBACK_TASKS.map(t => normalizeTaskRow({ ...t, seedKey: t.id }));
  }

  function readLocalTasks() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_TASKS_KEY) || 'null');
      if (Array.isArray(raw) && raw.length > 0) {
        return raw.map(normalizeTaskRow);
      }
    } catch (e) {}
    return null;
  }

  function writeLocalTasks(tasks) {
    try {
      localStorage.setItem(LOCAL_TASKS_KEY, JSON.stringify(tasks));
    } catch (e) {
      console.warn('[HandbookStore] Local cache quota warning:', e);
    }
  }

  // ── Fetch Tasks (Supabase items.__HANDBOOK_TASK__ -> Local -> Default) ──
  async function fetchTasks() {
    const client = getSupabase();
    if (client) {
      try {
        const { data, error } = await client
          .from('items')
          .select('*')
          .eq('system', TASK_SYSTEM_TAG)
          .order('quantity', { ascending: true })
          .order('created_at', { ascending: true });

        if (!error && Array.isArray(data) && data.length > 0) {
          const normalized = data.map(normalizeTaskRow);
          writeLocalTasks(normalized);
          return { tasks: normalized, source: 'supabase' };
        }
      } catch (err) {
        console.warn('[HandbookStore] Cloud fetch warning:', err);
      }
    }

    const localTasks = readLocalTasks();
    if (localTasks) {
      return { tasks: localTasks, source: 'local' };
    }

    return { tasks: getDefaultTasks(), source: 'seed' };
  }

  function buildItemPayload(task, currentUser) {
    const cleanLinks = normalizeLinks(task.links);
    const cleanPhotos = normalizePhotos(task.photos);
    const nowIso = new Date().toISOString();
    const actor = currentUser || 'admin';

    const meta = {
      seedKey: task.seedKey || '',
      department: normalizeDepartment(task.department),
      task_number: Number(task.task_number) || 1,
      title: String(task.title || '').trim(),
      questions: String(task.questions || ''),
      links: cleanLinks,
      photos: cleanPhotos,
      is_unlocked: Boolean(task.is_unlocked),
      updated_by: actor,
      updated_at: nowIso
    };

    return {
      name: meta.title,
      system: TASK_SYSTEM_TAG,
      subsystem: meta.department,
      quantity: meta.task_number,
      status: meta.is_unlocked ? 'unlocked' : 'locked',
      location: 'HANDBOOK',
      condition: task.seedKey || '',
      image_url: cleanPhotos[0] ? cleanPhotos[0].url : '',
      notes: JSON.stringify(meta),
      created_by: actor,
      updated_at: nowIso
    };
  }

  // Seed initial baseline curriculum into Supabase items table on first admin mutation
  async function ensureCloudSeeded(client, currentUser) {
    const { data: existing, error } = await client
      .from('items')
      .select('id, condition')
      .eq('system', TASK_SYSTEM_TAG);

    if (error) throw error;
    if (Array.isArray(existing) && existing.length > 0) {
      return existing;
    }

    const baseline = readLocalTasks() || getDefaultTasks();
    if (baseline.length === 0) return [];

    const rows = baseline.map(t => buildItemPayload({ ...t, seedKey: t.seedKey || t.id }, currentUser));
    const { data: inserted, error: insertErr } = await client
      .from('items')
      .insert(rows)
      .select('id, condition');

    if (insertErr) throw insertErr;
    return inserted || [];
  }

  function isUuid(id) {
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id || ''));
  }

  // ── Save (Create or Update) Task ───────────────────────────
  async function saveTask(taskInput, currentUser) {
    const client = getSupabase();
    const taskObj = normalizeTaskRow({
      ...taskInput,
      updated_by: currentUser || 'admin',
      updated_at: new Date().toISOString()
    });

    if (client) {
      const seededRows = await ensureCloudSeeded(client, currentUser);
      let targetId = isUuid(taskInput.id) ? taskInput.id : null;

      if (!targetId && taskInput.id && Array.isArray(seededRows)) {
        const match = seededRows.find(r => r.condition === taskInput.id);
        if (match) targetId = match.id;
      }

      const payload = buildItemPayload(taskObj, currentUser);

      if (targetId) {
        const updatePayload = { ...payload };
        delete updatePayload.created_by;
        const { data, error } = await client
          .from('items')
          .update(updatePayload)
          .eq('id', targetId)
          .select('*')
          .single();

        if (error) throw error;
        const saved = normalizeTaskRow(data);
        await fetchTasks(); // refresh local cache
        return saved;
      } else {
        const { data, error } = await client
          .from('items')
          .insert([payload])
          .select('*')
          .single();

        if (error) throw error;
        const saved = normalizeTaskRow(data);
        await fetchTasks();
        return saved;
      }
    }

    // Offline / local fallback
    const current = readLocalTasks() || getDefaultTasks();
    if (!taskObj.id) {
      taskObj.id = 'local-task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6);
      current.push(taskObj);
    } else {
      const idx = current.findIndex(t => t.id === taskObj.id);
      if (idx >= 0) current[idx] = taskObj;
      else current.push(taskObj);
    }
    writeLocalTasks(current);
    return taskObj;
  }

  // ── Delete Task ────────────────────────────────────────────
  async function deleteTask(taskId, currentUser) {
    const client = getSupabase();
    if (client) {
      const seededRows = await ensureCloudSeeded(client, currentUser);
      let targetId = isUuid(taskId) ? taskId : null;
      if (!targetId && Array.isArray(seededRows)) {
        const match = seededRows.find(r => r.condition === taskId);
        if (match) targetId = match.id;
      }
      if (targetId) {
        let seedKey = '';
        try {
          const { data: existingRow } = await client
            .from('items')
            .select('condition')
            .eq('id', targetId)
            .maybeSingle();
          if (existingRow && existingRow.condition) seedKey = existingRow.condition;
        } catch (e) {}

        const { error } = await client
          .from('items')
          .delete()
          .eq('id', targetId);
        if (error) throw error;
        await clearTaskCompletions({ id: targetId, seedKey });
      }
      await fetchTasks();
      return;
    }

    const current = (readLocalTasks() || getDefaultTasks()).filter(t => t.id !== taskId);
    writeLocalTasks(current);
  }

  // ── Task Completions (Per-Member Checkboxes) ───────────────
  function getTaskKey(task) {
    if (!task) return '';
    if (typeof task === 'string') return task;
    return task.seedKey ? String(task.seedKey) : String(task.id || '');
  }

  function readLocalCompletions() {
    try {
      const raw = JSON.parse(localStorage.getItem(LOCAL_COMPLETIONS_KEY) || '{}');
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
      const cleaned = {};
      Object.keys(raw).forEach(k => {
        if (!Array.isArray(raw[k])) return;
        const list = raw[k].filter(entry => {
          const uk = String((entry && (entry.userKey || entry.username)) || '').trim().toLowerCase();
          return uk && uk !== 'admin';
        });
        if (list.length > 0) cleaned[k] = list;
      });
      return cleaned;
    } catch (e) {
      return {};
    }
  }

  function writeLocalCompletions(map) {
    try {
      localStorage.setItem(LOCAL_COMPLETIONS_KEY, JSON.stringify(map || {}));
    } catch (e) {
      console.warn('[HandbookStore] Completion cache write warning:', e);
    }
  }

  async function fetchCompletions() {
    const client = getSupabase();
    if (client) {
      try {
        const { data, error } = await client
          .from('items')
          .select('*')
          .eq('system', COMPLETION_SYSTEM_TAG)
          .eq('status', 'completed')
          .order('updated_at', { ascending: false });

        if (!error && Array.isArray(data)) {
          const map = {};
          const seen = new Set();

          data.forEach(row => {
            let meta = {};
            if (row.notes && typeof row.notes === 'string' && row.notes.trim().startsWith('{')) {
              try { meta = JSON.parse(row.notes); } catch (e) {}
            }
            const taskKey = String(meta.taskKey || row.condition || meta.taskId || '').trim();
            const username = String(meta.username || row.created_by || row.subsystem || '').trim();
            const userKey = username.toLowerCase();
            if (!taskKey || !userKey || userKey === 'admin') return;

            const dedupKey = `${taskKey}::${userKey}`;
            if (seen.has(dedupKey)) return;
            seen.add(dedupKey);

            if (!map[taskKey]) map[taskKey] = [];
            map[taskKey].push({
              username,
              userKey,
              department: meta.department || row.location || '',
              completedAt: meta.completedAt || row.updated_at || row.created_at || ''
            });
          });

          writeLocalCompletions(map);
          return { completions: map, source: 'supabase' };
        }
      } catch (err) {
        console.warn('[HandbookStore] Cloud completions fetch warning:', err);
      }
    }

    return { completions: readLocalCompletions(), source: 'local' };
  }

  async function setTaskCompletion(task, username, isCompleted) {
    const taskKey = getTaskKey(task);
    const displayUser = String(username || '').trim();
    const userKey = displayUser.toLowerCase();
    if (!taskKey || !userKey) {
      throw new Error('Missing task or user identity.');
    }
    if (userKey === 'admin') {
      return readLocalCompletions();
    }

    const nowIso = new Date().toISOString();
    const department = task && task.department ? normalizeDepartment(task.department) : '';

    // Update local cache immediately
    const localMap = readLocalCompletions();
    const list = Array.isArray(localMap[taskKey]) ? [...localMap[taskKey]] : [];
    const filtered = list.filter(entry => String(entry.userKey || entry.username || '').toLowerCase() !== userKey);
    if (isCompleted) {
      filtered.unshift({
        username: displayUser,
        userKey,
        department,
        completedAt: nowIso
      });
    }
    if (filtered.length > 0) {
      localMap[taskKey] = filtered;
    } else {
      delete localMap[taskKey];
    }
    writeLocalCompletions(localMap);

    // Sync with Supabase items table
    const client = getSupabase();
    if (client) {
      if (isCompleted) {
        const { data: existing, error: selErr } = await client
          .from('items')
          .select('id')
          .eq('system', COMPLETION_SYSTEM_TAG)
          .eq('condition', taskKey)
          .eq('subsystem', userKey)
          .limit(1);

        if (selErr) throw selErr;

        const rowPayload = {
          name: '__TASK_COMPLETION__',
          system: COMPLETION_SYSTEM_TAG,
          subsystem: userKey,
          quantity: 1,
          status: 'completed',
          location: department || 'HANDBOOK',
          condition: taskKey,
          image_url: '',
          notes: JSON.stringify({
            taskKey,
            taskId: task && task.id ? task.id : taskKey,
            username: displayUser,
            department,
            completedAt: nowIso
          }),
          updated_at: nowIso
        };

        if (Array.isArray(existing) && existing.length > 0) {
          const { error: updErr } = await client
            .from('items')
            .update(rowPayload)
            .eq('id', existing[0].id);
          if (updErr) throw updErr;
        } else {
          const { error: insErr } = await client
            .from('items')
            .insert([{ ...rowPayload, created_by: displayUser }]);
          if (insErr) throw insErr;
        }
      } else {
        const { error: delErr } = await client
          .from('items')
          .delete()
          .eq('system', COMPLETION_SYSTEM_TAG)
          .eq('condition', taskKey)
          .eq('subsystem', userKey);
        if (delErr) throw delErr;
      }
    }

    return localMap;
  }

  async function clearTaskCompletions(task) {
    const taskKey = getTaskKey(task);
    if (!taskKey) return;

    const localMap = readLocalCompletions();
    delete localMap[taskKey];
    writeLocalCompletions(localMap);

    const client = getSupabase();
    if (client) {
      try {
        await client
          .from('items')
          .delete()
          .eq('system', COMPLETION_SYSTEM_TAG)
          .eq('condition', taskKey);
      } catch (e) {}
    }
  }

  // ── Rulebook Links Config (Cloud + Local + config.js) ──────
  function getLocalRulebookConfig() {
    const fromConfig = (typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG.rulebooks) ? SITE_CONFIG.rulebooks : {};
    let fromLocal = {};
    try {
      fromLocal = JSON.parse(localStorage.getItem(LOCAL_RULEBOOKS_KEY) || '{}');
    } catch (e) {}

    return {
      fsg: Object.assign({}, DEFAULT_RULEBOOKS.fsg, fromConfig.fsg || {}, fromLocal.fsg || {}),
      formulaBharat: Object.assign({}, DEFAULT_RULEBOOKS.formulaBharat, fromConfig.formulaBharat || {}, fromLocal.formulaBharat || {})
    };
  }

  async function fetchRulebookConfig() {
    const base = getLocalRulebookConfig();
    const client = getSupabase();
    if (!client) return base;

    try {
      const { data, error } = await client
        .from('items')
        .select('*')
        .eq('system', RULEBOOK_SYSTEM_TAG)
        .order('updated_at', { ascending: false })
        .limit(1);

      if (!error && Array.isArray(data) && data.length > 0 && data[0].notes) {
        const cloudCfg = JSON.parse(data[0].notes);
        const merged = {
          fsg: Object.assign({}, base.fsg, cloudCfg.fsg || {}),
          formulaBharat: Object.assign({}, base.formulaBharat, cloudCfg.formulaBharat || {})
        };
        try {
          localStorage.setItem(LOCAL_RULEBOOKS_KEY, JSON.stringify({
            fsg: { webpageUrl: merged.fsg.webpageUrl },
            formulaBharat: { webpageUrl: merged.formulaBharat.webpageUrl }
          }));
        } catch (e) {}
        return merged;
      }
    } catch (err) {
      console.warn('[HandbookStore] Cloud rulebook fetch warning:', err);
    }
    return base;
  }

  async function saveRulebookConfig(fsgUrl, fbUrl, currentUser) {
    const payloadObj = {
      fsg: { webpageUrl: String(fsgUrl || '').trim() },
      formulaBharat: { webpageUrl: String(fbUrl || '').trim() }
    };

    try {
      localStorage.setItem(LOCAL_RULEBOOKS_KEY, JSON.stringify(payloadObj));
    } catch (e) {}

    const client = getSupabase();
    if (client) {
      const nowIso = new Date().toISOString();
      const actor = currentUser || 'admin';
      const { data: existing, error: fetchErr } = await client
        .from('items')
        .select('id')
        .eq('system', RULEBOOK_SYSTEM_TAG)
        .limit(1);

      if (fetchErr) throw fetchErr;

      const row = {
        name: '__RULEBOOK_LINKS__',
        system: RULEBOOK_SYSTEM_TAG,
        subsystem: 'Regulations',
        quantity: 1,
        status: 'active',
        location: 'HANDBOOK',
        notes: JSON.stringify({ ...payloadObj, updated_by: actor, updated_at: nowIso }),
        updated_at: nowIso
      };

      if (Array.isArray(existing) && existing.length > 0) {
        const { error } = await client
          .from('items')
          .update(row)
          .eq('id', existing[0].id);
        if (error) throw error;
      } else {
        const { error } = await client
          .from('items')
          .insert([{ ...row, created_by: actor }]);
        if (error) throw error;
      }
    }

    return await fetchRulebookConfig();
  }

  // ── Client-Side Photo Compression (< 130KB) & Optional Upload ─
  function compressPhotoToMax130KB(file) {
    const MAX_BYTES = 130 * 1024;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file'));
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          const MAX_DIM = 1400;

          if (width > MAX_DIM || height > MAX_DIM) {
            if (width > height) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            } else {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          let quality = 0.84;
          let attempts = 0;

          function stepCompress() {
            attempts++;
            canvas.width = Math.max(1, Math.round(width));
            canvas.height = Math.max(1, Math.round(height));
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            canvas.toBlob((blob) => {
              if (!blob) {
                reject(new Error('Compression failed'));
                return;
              }
              if (blob.size <= MAX_BYTES || (quality <= 0.25 && width <= 320) || attempts > 10) {
                const cleanName = (file.name || 'task_photo').replace(/\.[^/.]+$/, '') + '.jpg';
                const compressedFile = new File([blob], cleanName, { type: 'image/jpeg' });
                resolve({
                  file: compressedFile,
                  dataUrl: canvas.toDataURL('image/jpeg', quality),
                  originalSize: file.size,
                  compressedSize: blob.size
                });
              } else {
                if (quality > 0.45) {
                  quality -= 0.14;
                } else {
                  width *= 0.8;
                  height *= 0.8;
                  quality = 0.55;
                }
                stepCompress();
              }
            }, 'image/jpeg', quality);
          }

          stepCompress();
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function processTaskPhoto(file) {
    const compressed = await compressPhotoToMax130KB(file);
    const client = getSupabase();
    let finalUrl = compressed.dataUrl;

    if (client) {
      try {
        const cleanName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.jpg`;
        const filePath = `handbook/${cleanName}`;
        const { error } = await client.storage
          .from('item-images')
          .upload(filePath, compressed.file, {
            cacheControl: '3600',
            upsert: false,
            contentType: 'image/jpeg'
          });
        if (!error) {
          const { data: pub } = client.storage.from('item-images').getPublicUrl(filePath);
          if (pub && pub.publicUrl) {
            finalUrl = pub.publicUrl;
          }
        }
      } catch (e) {
        // Fallback smoothly to compressed dataUrl
      }
    }

    return {
      id: 'ph_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name: (file.name || 'Engineering Diagram').replace(/\.[^/.]+$/, ''),
      url: finalUrl
    };
  }

  global.OjasHandbookStore = {
    DEPARTMENTS,
    TASK_SYSTEM_TAG,
    RULEBOOK_SYSTEM_TAG,
    COMPLETION_SYSTEM_TAG,
    escapeHtml,
    safeHttpUrl,
    normalizeDepartment,
    normalizeLinks,
    normalizePhotos,
    getTaskKey,
    fetchTasks,
    saveTask,
    deleteTask,
    fetchCompletions,
    setTaskCompletion,
    clearTaskCompletions,
    getLocalRulebookConfig,
    fetchRulebookConfig,
    saveRulebookConfig,
    processTaskPhoto
  };
})(window);
