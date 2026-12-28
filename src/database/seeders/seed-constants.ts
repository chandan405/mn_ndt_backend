import { GalleryCategory } from '../schemas/gallery-item.schema';
import { NdtCategory } from '../schemas/ndt-service.schema';
import { ServiceCategory } from '../schemas/service.schema';
import { TeamCategory } from '../schemas/team-member.schema';

export const SYSTEM_PERMISSIONS: Array<{
  code: string;
  module: string;
  action: string;
  description: string;
}> = [
  {
    code: 'dashboard.read',
    module: 'dashboard',
    action: 'read',
    description: 'View admin dashboard metrics',
  },
  {
    code: 'company.read',
    module: 'company',
    action: 'read',
    description: 'View company profile and locations',
  },
  {
    code: 'company.update',
    module: 'company',
    action: 'update',
    description: 'Update company profile and locations',
  },
  {
    code: 'cms.read',
    module: 'cms',
    action: 'read',
    description: 'View CMS pages, SEO, and settings',
  },
  {
    code: 'cms.update',
    module: 'cms',
    action: 'update',
    description: 'Edit CMS pages, SEO, and settings',
  },
  {
    code: 'services.read',
    module: 'services',
    action: 'read',
    description: 'View consultancy and TPI services',
  },
  { code: 'services.create', module: 'services', action: 'create', description: 'Create services' },
  { code: 'services.update', module: 'services', action: 'update', description: 'Update services' },
  { code: 'services.delete', module: 'services', action: 'delete', description: 'Delete services' },
  { code: 'ndt.read', module: 'ndt', action: 'read', description: 'View NDT service catalog' },
  {
    code: 'ndt.create',
    module: 'ndt',
    action: 'create',
    description: 'Create NDT service entries',
  },
  {
    code: 'ndt.update',
    module: 'ndt',
    action: 'update',
    description: 'Update NDT service entries',
  },
  {
    code: 'ndt.delete',
    module: 'ndt',
    action: 'delete',
    description: 'Delete NDT service entries',
  },
  { code: 'industries.read', module: 'industries', action: 'read', description: 'View industries' },
  {
    code: 'industries.create',
    module: 'industries',
    action: 'create',
    description: 'Create industries',
  },
  {
    code: 'industries.update',
    module: 'industries',
    action: 'update',
    description: 'Update industries',
  },
  {
    code: 'industries.delete',
    module: 'industries',
    action: 'delete',
    description: 'Delete industries',
  },
  {
    code: 'projects.manage',
    module: 'projects',
    action: 'manage',
    description: 'Create, update, publish, and archive projects',
  },
  {
    code: 'clients.manage',
    module: 'clients',
    action: 'manage',
    description: 'Manage clients and verification status',
  },
  {
    code: 'team.manage',
    module: 'team',
    action: 'manage',
    description: 'Manage leadership and engineering team profiles',
  },
  {
    code: 'training.read',
    module: 'training',
    action: 'read',
    description: 'View training courses, batches, and registrations',
  },
  {
    code: 'training.manage',
    module: 'training',
    action: 'manage',
    description: 'Manage training courses and batches',
  },
  {
    code: 'training.review',
    module: 'training',
    action: 'review',
    description: 'Review and confirm candidate training registrations',
  },
  {
    code: 'training.certificates',
    module: 'training',
    action: 'certificates',
    description: 'Issue and download trainee training completion certificates',
  },
  {
    code: 'enquiries.read',
    module: 'enquiries',
    action: 'read',
    description: 'View customer enquiries and CRM activities',
  },
  {
    code: 'enquiries.assign',
    module: 'enquiries',
    action: 'assign',
    description: 'Assign enquiries to staff',
  },
  {
    code: 'enquiries.update',
    module: 'enquiries',
    action: 'update',
    description: 'Update enquiry status and add internal notes',
  },
  {
    code: 'media.manage',
    module: 'media',
    action: 'manage',
    description: 'Upload and manage media assets',
  },
  {
    code: 'users.manage',
    module: 'users',
    action: 'manage',
    description: 'Create, update, and deactivate user accounts',
  },
  {
    code: 'roles.manage',
    module: 'roles',
    action: 'manage',
    description: 'Manage roles and permissions',
  },
  {
    code: 'reports.read',
    module: 'reports',
    action: 'read',
    description: 'View analytics and operational reports',
  },
  {
    code: 'audit_logs.read',
    module: 'audit_logs',
    action: 'read',
    description: 'View security and administrative audit logs',
  },
  {
    code: 'settings.manage',
    module: 'settings',
    action: 'manage',
    description: 'Update system settings',
  },
];

export const SYSTEM_ROLES = [
  {
    name: 'SUPER_ADMIN',
    displayName: 'Super Administrator',
    description: 'Full unrestricted administrative access across all modules.',
    permissionCodes: ['*'],
    isSystemRole: true,
  },
  {
    name: 'ADMIN',
    displayName: 'Administrator',
    description: 'Platform administrator managing operations, content, users, and CRM.',
    permissionCodes: SYSTEM_PERMISSIONS.map((p) => p.code).filter((c) => c !== 'roles.manage'),
    isSystemRole: true,
  },
  {
    name: 'CONTENT_MANAGER',
    displayName: 'Content Manager',
    description: 'Manages corporate profile, CMS pages, projects, clients, team, and media.',
    permissionCodes: [
      'dashboard.read',
      'company.read',
      'company.update',
      'cms.read',
      'cms.update',
      'projects.manage',
      'clients.manage',
      'team.manage',
      'media.manage',
    ],
    isSystemRole: true,
  },
  {
    name: 'SERVICE_MANAGER',
    displayName: 'Service Manager',
    description: 'Manages NDT services, consultancy, third-party inspection, and industries.',
    permissionCodes: [
      'dashboard.read',
      'services.read',
      'services.create',
      'services.update',
      'services.delete',
      'ndt.read',
      'ndt.create',
      'ndt.update',
      'ndt.delete',
      'industries.read',
      'industries.create',
      'industries.update',
      'industries.delete',
      'media.manage',
    ],
    isSystemRole: true,
  },
  {
    name: 'TRAINING_MANAGER',
    displayName: 'Training Manager',
    description: 'Manages NDT training courses, batches, and candidate registration reviews.',
    permissionCodes: [
      'dashboard.read',
      'training.read',
      'training.manage',
      'training.review',
      'media.manage',
      'reports.read',
    ],
    isSystemRole: true,
  },
  {
    name: 'ENQUIRY_MANAGER',
    displayName: 'Enquiry Manager',
    description: 'Manages inbound customer enquiries, assignments, follow-ups, and quotes.',
    permissionCodes: [
      'dashboard.read',
      'enquiries.read',
      'enquiries.assign',
      'enquiries.update',
      'reports.read',
    ],
    isSystemRole: true,
  },
  {
    name: 'VIEWER',
    displayName: 'Read-Only Viewer',
    description: 'Read-only access to dashboard, reports, enquiries, and training overview.',
    permissionCodes: [
      'dashboard.read',
      'company.read',
      'cms.read',
      'services.read',
      'ndt.read',
      'industries.read',
      'training.read',
      'enquiries.read',
      'reports.read',
    ],
    isSystemRole: true,
  },
  {
    name: 'CUSTOMER',
    displayName: 'Customer Portal User (Future Release 2)',
    description: 'Reserved role for future customer portal authentication boundary.',
    permissionCodes: [],
    isSystemRole: true,
  },
  {
    name: 'TRAINEE',
    displayName: 'Training Candidate / Trainee',
    description:
      'Authenticated trainee account for profile management, course tracking, and certificate downloads.',
    permissionCodes: [],
    isSystemRole: true,
  },
];

export const SEED_NDT_SERVICES: Array<{
  code: string;
  slug: string;
  title: string;
  category: NdtCategory;
  introduction: string;
  technicalExplanation: string;
  workingPrinciple: string;
  applications: string[];
  benefits: string[];
  inspectionProcess: string[];
  equipmentInfo: string[];
  standards: string[];
  isVerified: boolean;
  displayOrder: number;
}> = [
  // Conventional NDT (8)
  {
    code: 'UT',
    slug: 'ultrasonic-testing-ut',
    title: 'Ultrasonic Testing (UT)',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Ultrasonic Testing uses high-frequency sound waves for internal defect detection and thickness measurement without damaging the component.',
    technicalExplanation:
      'High-frequency acoustic pulses are transmitted into the test material using a piezoelectric transducer. Reflections from internal discontinuities or the back wall are analyzed to determine defect depth, size, and material thickness.',
    workingPrinciple:
      'Pulse-echo acoustic wave propagation and reflection across material boundaries and discontinuities.',
    applications: ['Weld inspection', 'Plates', 'Forgings', 'Pressure vessels'],
    benefits: [
      'Detects deep subsurface and volumetric flaws',
      'Requires access to only one side of the component',
      'Provides accurate depth and thickness measurement',
      'Non-hazardous to nearby personnel',
    ],
    inspectionProcess: [
      'Surface preparation and couplant application',
      'Instrument calibration on reference blocks',
      'Systematic ultrasonic scanning of inspection zone',
      'Signal evaluation, defect sizing, and reporting',
    ],
    equipmentInfo: [
      'Calibrated digital ultrasonic flaw detector and transducers (details verified per project)',
    ],
    standards: ['ASNT', 'AWS', 'ASTM', 'API Standards'],
    isVerified: true,
    displayOrder: 1,
  },
  {
    code: 'MT',
    slug: 'magnetic-particle-testing-mt',
    title: 'Magnetic Particle Testing (MT / MPI)',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Magnetic Particle Testing detects surface and near-surface cracks in ferromagnetic materials.',
    technicalExplanation:
      'A magnetic field is induced in the ferromagnetic part. Surface or near-surface discontinuities disrupt magnetic flux, creating flux leakage fields that attract fine ferromagnetic particles to reveal the indication.',
    workingPrinciple: 'Magnetic flux leakage attracting visible or fluorescent magnetic particles.',
    applications: ['Welds', 'Forgings', 'Castings', 'Shafts'],
    benefits: [
      'Rapid detection of fine surface and shallow subsurface cracks',
      'Minimal pre-cleaning compared to penetrant methods',
      'Effective on complex geometries in ferromagnetic steels',
    ],
    inspectionProcess: [
      'Surface cleaning and contrast preparation',
      'Magnetization using yoke or coil technique',
      'Application of dry or wet magnetic particles',
      'Indication interpretation under proper lighting and demagnetization',
    ],
    equipmentInfo: ['Calibrated electromagnetic yokes and calibrated magnetic field indicators'],
    standards: ['ASNT', 'AWS', 'ASTM'],
    isVerified: true,
    displayOrder: 2,
  },
  {
    code: 'PT',
    slug: 'liquid-penetrant-testing-pt',
    title: 'Liquid Penetrant Testing (PT)',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Liquid (Dye) Penetrant Testing is used to detect open surface defects in metallic and non-metallic components.',
    technicalExplanation:
      'A low-viscosity penetrant liquid enters surface-breaking discontinuities via capillary action. After excess surface penetrant is removed, a developer draws the trapped penetrant out to produce a visible or fluorescent indication.',
    workingPrinciple: 'Capillary action of liquid dye in surface-open discontinuities.',
    applications: [
      'Aerospace components',
      'Stainless steel parts',
      'Aluminium components',
      'Non-porous welds',
    ],
    benefits: [
      'High sensitivity to tight surface-breaking cracks and porosity',
      'Applicable to non-magnetic metals and non-porous materials',
      'Portable and cost-effective field inspection',
    ],
    inspectionProcess: [
      'Thorough surface pre-cleaning and drying',
      'Penetrant application and controlled dwell time',
      'Excess penetrant removal and developer application',
      'Visual evaluation and post-inspection cleaning',
    ],
    equipmentInfo: ['Solvent-removable or water-washable dye/fluorescent penetrant consumables'],
    standards: ['ASNT', 'AWS', 'ASTM'],
    isVerified: true,
    displayOrder: 3,
  },
  {
    code: 'VT',
    slug: 'visual-testing-vt',
    title: 'Visual Testing (VT)',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Visual Testing provides direct and aided surface inspection of welds, structures, piping, and industrial equipment.',
    technicalExplanation:
      'Trained inspection engineers evaluate surface geometry, alignment, weld profile, corrosion, and physical damage using calibrated gauges and optical aids.',
    workingPrinciple:
      'Direct or optically assisted observation under controlled illumination and viewing angles.',
    applications: [
      'Weld profiles',
      'Piping and pressure vessels',
      'Structural steelwork',
      'In-service equipment',
    ],
    benefits: [
      'Immediate baseline assessment prior to volumetric testing',
      'Identifies workmanship, fit-up, and surface condition anomalies early',
    ],
    inspectionProcess: [
      'Review of applicable drawings and acceptance criteria',
      'Illumination verification and dimensional/weld gauge checks',
      'Documentation of observations and photographic evidence',
    ],
    equipmentInfo: ['Calibrated weld gauges, optical magnifiers, and light meters'],
    standards: ['ASNT', 'AWS / ASME (project-specific)'],
    isVerified: true,
    displayOrder: 4,
  },
  {
    code: 'UTM',
    slug: 'ultrasonic-thickness-measurement-utm',
    title: 'Ultrasonic Thickness Measurement (UTM)',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Ultrasonic Thickness Measurement determines remaining wall thickness of pipes, tanks, plates, and vessels to monitor corrosion and erosion.',
    technicalExplanation:
      'Precision dual-element transducers measure round-trip transit time of ultrasonic pulses through metallic walls, calculating remaining thickness without cutting or drilling.',
    workingPrinciple:
      'Time-of-flight measurement of longitudinal ultrasonic waves across wall thickness.',
    applications: [
      'Storage tanks',
      'Process pipelines',
      'Pressure vessels',
      'Marine hulls and plates',
    ],
    benefits: [
      'Accurate wall loss tracking for fitness-for-service and maintenance',
      'Non-intrusive measurement during shutdown or in-service conditions',
    ],
    inspectionProcess: [
      'Grid layout marking and surface preparation',
      'Velocity calibration on material reference standard',
      'Point-by-point thickness logging and corrosion rate mapping',
    ],
    equipmentInfo: ['Calibrated digital ultrasonic thickness gauges'],
    standards: ['ASNT', 'ASTM', 'API Standards'],
    isVerified: true,
    displayOrder: 5,
  },
  {
    code: 'VBT',
    slug: 'vacuum-box-testing',
    title: 'Vacuum Box Testing',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Vacuum Box Testing detects through-thickness leaks in storage tank bottoms, lap welds, and seam welds.',
    technicalExplanation:
      'A soap solution is applied to the weld seam and covered by a transparent vacuum box. Creating a partial vacuum draws air through any leak path, forming visible soap bubbles.',
    workingPrinciple:
      'Differential pressure bubble formation across through-wall weld discontinuities.',
    applications: ['Storage tank floor seams', 'Shell-to-bottom welds', 'Containment liners'],
    benefits: [
      'Immediate visual confirmation of through-thickness leaks',
      'Practical field verification for tank floor integrity',
    ],
    inspectionProcess: [
      'Weld seam cleaning and leak-detection solution application',
      'Vacuum box placement and pressure differential verification',
      'Observation of weld seam for bubble indications',
    ],
    equipmentInfo: ['Calibrated vacuum box assembly with vacuum gauge'],
    standards: ['API Standards', 'ASME (project-specific)'],
    isVerified: true,
    displayOrder: 6,
  },
  {
    code: 'HT',
    slug: 'hardness-testing',
    title: 'Hardness Testing',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Portable Hardness Testing verifies material hardness on welds, heat-affected zones, forgings, and in-service components.',
    technicalExplanation:
      'Portable rebound or ultrasonic contact impedance hardness testers measure surface hardness on site to verify post-weld heat treatment effectiveness and material properties.',
    workingPrinciple: 'Rebound velocity ratio or ultrasonic contact impedance shift measurement.',
    applications: [
      'Heat-affected zones',
      'Post-weld heat treatment verification',
      'Castings and forgings',
      'Shafts',
    ],
    benefits: [
      'In-situ verification without destructive sampling',
      'Supports heat-treatment quality assurance',
    ],
    inspectionProcess: [
      'Local surface grinding/polishing to required finish',
      'Calibration verification on certified hardness test block',
      'Multi-point hardness readings and average reporting',
    ],
    equipmentInfo: ['Calibrated portable hardness testing instruments'],
    standards: ['ASTM', 'IS'],
    isVerified: true,
    displayOrder: 7,
  },
  {
    code: 'VBI',
    slug: 'video-borescope-inspection',
    title: 'Video Borescope Inspection',
    category: NdtCategory.CONVENTIONAL_NDT,
    introduction:
      'Video Borescope Inspection enables remote visual examination of internal bores, heat exchanger tubes, turbines, and confined cavities.',
    technicalExplanation:
      'An articulated optical probe with integrated illumination captures high-resolution video and still imagery inside restricted-access components without full disassembly.',
    workingPrinciple: 'Remote optical imaging via flexible illuminated fiber/video probe.',
    applications: [
      'Boiler and heat exchanger tubes',
      'Turbines and gearboxes',
      'Internal pipe welds',
    ],
    benefits: [
      'Minimizes costly equipment teardown',
      'Records high-resolution visual evidence for engineering review',
    ],
    inspectionProcess: [
      'Access port identification and safe isolation',
      'Controlled probe insertion and articulation',
      'Video/image capture and defect documentation',
    ],
    equipmentInfo: ['Articulated industrial video borescope system'],
    standards: ['ASNT', 'Project-specific inspection procedures'],
    isVerified: true,
    displayOrder: 8,
  },

  // Advanced & Specialised NDT (6)
  {
    code: 'ECT',
    slug: 'eddy-current-testing-ect',
    title: 'Eddy Current Testing (ECT)',
    category: NdtCategory.ADVANCED_NDT,
    introduction:
      'Eddy Current Testing detects cracks, corrosion, and material variations in conductive components using electromagnetic induction.',
    technicalExplanation:
      'An alternating current coil induces eddy currents inside conductive parts. Defects, wall thinning, or conductivity changes alter the coil impedance, enabling rapid defect and tube inspection.',
    workingPrinciple:
      'Electromagnetic induction and impedance plane analysis in conductive materials.',
    applications: [
      'Heat exchanger tubes',
      'Aircraft components',
      'Surface crack detection',
      'Thickness measurement',
      'Corrosion mapping',
      'Coating thickness measurement',
    ],
    benefits: [
      'High-speed non-contact inspection through thin coatings',
      'Sensitive to fine surface cracks and tube wall loss',
      'No couplant required',
    ],
    inspectionProcess: [
      'Probe selection and reference tube/standard calibration',
      'Frequency optimization for depth of penetration',
      'Automated or manual scanning and impedance signal analysis',
    ],
    equipmentInfo: ['Multi-frequency eddy current instrument and application-specific probes'],
    standards: ['ASNT', 'AWS', 'ASTM'],
    isVerified: true,
    displayOrder: 9,
  },
  {
    code: 'RT',
    slug: 'radiographic-testing-rt',
    title: 'Radiographic Testing (RT)',
    category: NdtCategory.ADVANCED_NDT,
    introduction:
      'Radiographic Testing detects internal volumetric defects using X-rays or gamma rays without damaging the component.',
    technicalExplanation:
      'Penetrating radiation passes through the test object onto film or digital detectors. Variations in thickness or internal voids absorb radiation differently, producing a permanent radiographic image aligned with AWS, ASME, and API weld acceptance criteria.',
    workingPrinciple:
      'Differential attenuation of X-ray or gamma radiation through material thickness.',
    applications: ['Pressure vessels', 'Pipelines', 'Weld inspection', 'Castings'],
    benefits: [
      'Permanent visual record of internal discontinuities',
      'Detects both internal volumetric flaws and root defects',
    ],
    inspectionProcess: [
      'Radiation safety perimeter establishment and regulatory compliance checks',
      'IQI placement, exposure calculation, and radiographic shooting',
      'Film processing/digitization and qualified radiographer interpretation',
    ],
    equipmentInfo: [
      'Industrial radiography sources and calibrated film/viewing systems under strict radiation safety controls',
    ],
    standards: ['ASNT', 'AWS', 'ASTM', 'API Standards'],
    isVerified: true,
    displayOrder: 10,
  },
  {
    code: 'SRHT',
    slug: 'stress-relieving-heat-treatment',
    title: 'Stress Relieving / Heat Treatment',
    category: NdtCategory.ADVANCED_NDT,
    introduction:
      'Controlled Post-Weld Heat Treatment (PWHT) and stress relieving services reduce residual welding stresses in pressure vessels and piping.',
    technicalExplanation:
      'Controlled thermal cycles using calibrated thermocouples and temperature recorders relieve residual stresses and improve metallurgical stability.',
    workingPrinciple:
      'Controlled heating, soaking, and cooling cycles per code-specified thermal profiles.',
    applications: [
      'Pressure vessel welds',
      'Process piping joints',
      'Heavy structural fabrications',
    ],
    benefits: [
      'Reduces residual tensile stresses and hydrogen cracking risk',
      'Provides documented time-temperature chart verification',
    ],
    inspectionProcess: [
      'Thermocouple attachment and ceramic pad setup',
      'Thermal ramp, soak, and controlled cooling execution',
      'Hardness verification and thermal chart certification',
    ],
    equipmentInfo: ['Calibrated multi-zone PWHT controllers and temperature recorders'],
    standards: ['ASME / IS / Project Heat Treatment Procedures'],
    isVerified: false,
    displayOrder: 11,
  },
  {
    code: 'PAUT',
    slug: 'phased-array-ultrasonic-testing-paut',
    title: 'Phased Array Ultrasonic Testing (PAUT)',
    category: NdtCategory.ADVANCED_NDT,
    introduction:
      'Phased Array Ultrasonic Testing uses multi-element probes for electronic beam steering, focusing, and high-resolution weld imaging.',
    technicalExplanation:
      'Multiple ultrasonic elements are pulsed with controlled time delays to sweep and focus sound beams across welds and complex geometries per AWS D1.1, ASME, and API standards, generating A/B/C/S-scan cross-sectional views.',
    workingPrinciple:
      'Constructive wave interference via electronically timed multi-element transducer arrays.',
    applications: [
      'Critical weld inspection',
      'Pressure vessels',
      'Pipelines',
      'Corrosion mapping',
    ],
    benefits: [
      'Permanent encoded digital scan records',
      'Faster coverage and improved defect characterization over single-angle UT',
    ],
    inspectionProcess: [
      'Scan plan design and focal law configuration',
      'Sensitivity, TCG, and encoder calibration',
      'Encoded weld scanning and offline scan data analysis',
    ],
    equipmentInfo: [
      'Phased array ultrasonic unit, multi-element probes, wedges, and position encoders',
    ],
    standards: ['ASNT', 'AWS', 'ASTM', 'API Standards'],
    isVerified: true,
    displayOrder: 12,
  },
  {
    code: 'TOFD',
    slug: 'time-of-flight-diffraction-tofd',
    title: 'Time of Flight Diffraction (TOFD)',
    category: NdtCategory.ADVANCED_NDT,
    introduction:
      'Time of Flight Diffraction provides precise flaw height sizing and detection across thick-walled welds using diffracted wave tips.',
    technicalExplanation:
      'A pair of angled longitudinal transducers straddles the weld; tips of embedded defects diffract ultrasonic energy regardless of flaw orientation, enabling accurate through-wall sizing aligned with AWS, ASME, and ASTM procedures.',
    workingPrinciple:
      'Arrival-time measurement of ultrasonic waves diffracted from upper and lower crack tips.',
    applications: [
      'Thick-section pressure vessel welds',
      'Pipeline girth welds',
      'Power plant headers',
    ],
    benefits: [
      'High accuracy in flaw height sizing independent of echo amplitude',
      'Full digital B-scan/D-scan audit trail',
    ],
    inspectionProcess: [
      'PCS setup and lateral wave/backwall calibration',
      'Encoded parallel weld scanning',
      'Diffraction hyperbola analysis and sizing report',
    ],
    equipmentInfo: ['TOFD-capable ultrasonic flaw detector, matched probes, and encoded scanner'],
    standards: ['ASNT', 'AWS', 'ASTM'],
    isVerified: true,
    displayOrder: 13,
  },
  {
    code: 'PMI',
    slug: 'positive-material-identification-pmi',
    title: 'Positive Material Identification (PMI)',
    category: NdtCategory.ADVANCED_NDT,
    introduction:
      'Positive Material Identification verifies alloy chemical composition on site to prevent material mix-ups in critical piping and equipment.',
    technicalExplanation:
      'Non-destructive elemental analysis verifies alloy grades against material test certificates on stainless steels, alloy steels, and nickel-based components.',
    workingPrinciple: 'Non-destructive elemental spectroscopy for alloy grade verification.',
    applications: [
      'Refinery and petrochemical piping',
      'Valves, flanges, and weld deposits',
      'Incoming raw material verification',
    ],
    benefits: [
      'Rapid grade verification without cutting material samples',
      'Prevents catastrophic alloy mix-ups in corrosive or high-temperature service',
    ],
    inspectionProcess: [
      'Surface cleaning to remove scale or coatings',
      'Calibration check against certified alloy reference standard',
      'Elemental measurement and alloy grade verification report',
    ],
    equipmentInfo: ['Calibrated portable alloy analyzer'],
    standards: ['ASTM', 'API Standards'],
    isVerified: false,
    displayOrder: 14,
  },

  // Civil NDT & Structural Health Assessment (8)
  {
    code: 'RH',
    slug: 'rebound-hammer-test',
    title: 'Rebound Hammer Test',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Rebound Hammer Testing evaluates surface hardness and comparative compressive strength uniformity of hardened concrete structures.',
    technicalExplanation:
      'A spring-driven mass impacts the concrete surface through a plunger; the rebound number correlates to surface hardness and concrete uniformity across structural elements.',
    workingPrinciple:
      'Elastic rebound energy measurement of a standardized spring-loaded impact mass.',
    applications: ['Columns, beams, and slabs', 'Bridges and flyovers', 'Industrial foundations'],
    benefits: [
      'Quick, non-destructive uniformity screening across large concrete structures',
      'Supports combined concrete health evaluations with UPV',
    ],
    inspectionProcess: [
      'Grinding concrete surface smooth and removing plaster',
      'Anvil calibration verification',
      'Grid-based impact readings and statistical reporting',
    ],
    equipmentInfo: ['Calibrated concrete test hammer and calibration anvil'],
    standards: ['IS', 'ASTM'],
    isVerified: true,
    displayOrder: 15,
  },
  {
    code: 'UPV',
    slug: 'ultrasonic-pulse-velocity-upv',
    title: 'Ultrasonic Pulse Velocity (UPV)',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Ultrasonic Pulse Velocity assesses concrete homogeneity, internal voids, honeycombing, and crack depth in concrete structures.',
    technicalExplanation:
      'An ultrasonic pulse is transmitted through concrete between transducers. Pulse velocity indicates concrete density, uniformity, and presence of internal cracks or cavities.',
    workingPrinciple: 'Measurement of longitudinal stress wave transit velocity through concrete.',
    applications: [
      'Concrete structural health assessment',
      'Honeycomb and void detection',
      'Fire/damage evaluation',
    ],
    benefits: [
      'Detects internal concrete deterioration without coring',
      'Evaluates structural uniformity across columns, beams, and foundations',
    ],
    inspectionProcess: [
      'Transducer path length measurement (direct, semi-direct, or indirect)',
      'Couplant application and reference bar calibration',
      'Velocity calculation and IS-code quality classification',
    ],
    equipmentInfo: ['Calibrated concrete UPV instrument with 54 kHz transducers'],
    standards: ['IS', 'ASTM'],
    isVerified: true,
    displayOrder: 16,
  },
  {
    code: 'HCP',
    slug: 'half-cell-potential-test',
    title: 'Half-Cell Potential Test',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Half-Cell Potential Testing evaluates the probability of active reinforcement steel corrosion inside concrete structures.',
    technicalExplanation:
      'Electrical potential difference between embedded rebar and a standard reference half-cell electrode on the concrete surface maps active corrosion risk zones.',
    workingPrinciple: 'Electrochemical half-cell potential mapping of embedded reinforcing steel.',
    applications: [
      'Marine concrete structures',
      'Bridges and piers',
      'Industrial plant civil structures',
    ],
    benefits: [
      'Identifies hidden rebar corrosion probability before spalling occurs',
      'Guides targeted structural repair and rehabilitation',
    ],
    inspectionProcess: [
      'Rebar electrical continuity check and pre-wetting',
      'Grid-based half-cell potential measurement',
      'Equipotential contour mapping per standard thresholds',
    ],
    equipmentInfo: [
      'Calibrated copper-copper sulfate reference electrode and high-impedance voltmeter',
    ],
    standards: ['ASTM', 'IS'],
    isVerified: true,
    displayOrder: 17,
  },
  {
    code: 'REBAR',
    slug: 'rebar-locator-cover-meter-test',
    title: 'Rebar Locator / Cover Meter Test',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Rebar Locator and Cover Meter Testing maps reinforcing bar location, spacing, orientation, and concrete cover depth non-destructively.',
    technicalExplanation:
      'Electromagnetic pulse-induction sensors detect embedded steel reinforcement beneath concrete cover, enabling structural verification and safe core-drilling layouts.',
    workingPrinciple: 'Electromagnetic eddy-current / pulse-induction detection of embedded steel.',
    applications: [
      'As-built structural verification',
      'Pre-coring rebar avoidance',
      'Durability cover audits',
    ],
    benefits: [
      'Prevents accidental cutting of structural rebar during drilling',
      'Verifies concrete cover compliance for corrosion durability',
    ],
    inspectionProcess: [
      'Element grid marking',
      'Line and area scanning for rebar alignment and cover depth',
      'Annotated structural reinforcement layout report',
    ],
    equipmentInfo: ['Calibrated electromagnetic rebar locator / cover meter'],
    standards: ['IS', 'BS / ASTM (project-specific)'],
    isVerified: true,
    displayOrder: 18,
  },
  {
    code: 'CTA',
    slug: 'concrete-thickness-assessment',
    title: 'Concrete Thickness Assessment',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Non-destructive concrete thickness assessment evaluates slab, pavement, and retaining wall thickness where single-sided access exists.',
    technicalExplanation:
      'Stress-wave echo methods measure reflected wave transit times from the opposite concrete boundary to estimate member thickness.',
    workingPrinciple: 'Impact-echo / ultrasonic stress-wave reflection across concrete thickness.',
    applications: [
      'Industrial slabs',
      'Pavements and runways',
      'Tunnel linings and retaining walls',
    ],
    benefits: ['Verifies slab thickness without destructive cutting across large areas'],
    inspectionProcess: [
      'Grid definition and surface preparation',
      'Reference calibration and acoustic signal acquisition',
      'Thickness mapping and engineering summary',
    ],
    equipmentInfo: ['Civil NDT acoustic/impact thickness evaluation tools'],
    standards: ['ASTM', 'IS'],
    isVerified: false,
    displayOrder: 19,
  },
  {
    code: 'CORE',
    slug: 'concrete-core-testing-coordination',
    title: 'Concrete Core Testing Coordination',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Coordinated concrete core extraction and laboratory compressive strength verification integrated with non-destructive UPV and Rebound Hammer surveys.',
    technicalExplanation:
      'Following non-destructive rebar locating to avoid reinforcement damage, representative concrete cores are extracted and coordinated for accredited laboratory compressive testing.',
    workingPrinciple: 'Rebar-safe core sampling correlated with in-situ UPV/Rebound surveys.',
    applications: [
      'Structural strength audit',
      'Building rehabilitation assessment',
      'Quality disputes',
    ],
    benefits: ['Provides direct compressive correlation alongside wide-area NDT'],
    inspectionProcess: [
      'Rebar scan prior to core selection',
      'Controlled core extraction and end preparation',
      'Laboratory testing coordination and combined NDT correlation report',
    ],
    equipmentInfo: ['Rebar locator + coordinated coring and laboratory testing workflow'],
    standards: ['IS', 'ASTM'],
    isVerified: false,
    displayOrder: 20,
  },
  {
    code: 'SCA',
    slug: 'structural-condition-assessment',
    title: 'Structural Condition Assessment',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Comprehensive Structural Health Assessment combining visual audits, UPV, Rebound Hammer, Half-Cell Potential, and Rebar mapping for buildings and industrial plants.',
    technicalExplanation:
      'Multi-method civil NDT investigations diagnose distress, cracking, corrosion, and concrete quality degradation to support structural engineering decisions.',
    workingPrinciple: 'Integrated multi-parameter non-destructive civil diagnostic testing.',
    applications: [
      'Industrial structures',
      'Bridges and culverts',
      'Commercial and public buildings',
    ],
    benefits: ['Actionable structural health baseline for maintenance and retrofitting'],
    inspectionProcess: [
      'Visual distress mapping and drawing review',
      'Multi-method civil NDT field testing',
      'Consolidated structural condition diagnostic report',
    ],
    equipmentInfo: ['Integrated Civil NDT suite (UPV, Rebound Hammer, Half-Cell, Cover Meter)'],
    standards: ['IS', 'ASTM'],
    isVerified: true,
    displayOrder: 21,
  },
  {
    code: 'CAR',
    slug: 'corrosion-assessment-of-reinforcement',
    title: 'Corrosion Assessment of Reinforcement',
    category: NdtCategory.CIVIL_NDT,
    introduction:
      'Targeted reinforcement corrosion assessment identifying electrochemically active steel degradation, cover deficiency, and delamination zones.',
    technicalExplanation:
      'Combines half-cell potential mapping, concrete cover measurement, and visual/sounding delamination checks to quantify reinforcement durability risk.',
    workingPrinciple: 'Electrochemical potential and physical cover evaluation of embedded steel.',
    applications: ['Coastal and marine concrete structures', 'Chemical plants', 'Aging bridges'],
    benefits: ['Prioritizes rehabilitation expenditure on high-risk structural zones'],
    inspectionProcess: [
      'Cover depth and rebar continuity survey',
      'Half-cell potential mapping',
      'Risk classification and remediation support inputs',
    ],
    equipmentInfo: ['Half-cell potential meter and cover meter'],
    standards: ['ASTM', 'IS'],
    isVerified: true,
    displayOrder: 22,
  },

  // Condition Monitoring Services (5 — per company profile Slide 24 & prompt Section 6)
  {
    code: 'CM-VIB',
    slug: 'vibration-analysis',
    title: 'Vibration Analysis',
    category: NdtCategory.CONDITION_MONITORING,
    introduction:
      'Condition monitoring vibration analysis detects rotating machinery imbalance, misalignment, bearing wear, and looseness early.',
    technicalExplanation:
      'Periodic vibration spectrum and overall velocity/acceleration measurements identify mechanical faults before unplanned equipment breakdown.',
    workingPrinciple: 'Time-waveform and FFT frequency spectrum analysis of machine vibration.',
    applications: [
      'Pumps, compressors, and motors',
      'Turbines and fans',
      'Plant rotating machinery',
    ],
    benefits: ['Reduces unplanned downtime through predictive maintenance'],
    inspectionProcess: [
      'Sensor mounting at bearing housings',
      'Baseline and trend spectrum acquisition',
      'Diagnostic severity reporting',
    ],
    equipmentInfo: ['Condition monitoring vibration analyzer (scope confirmed per project)'],
    standards: ['Applicable industrial vibration standards (project-specific)'],
    isVerified: false,
    displayOrder: 23,
  },
  {
    code: 'CM-NOISE',
    slug: 'noise-monitoring',
    title: 'Noise Monitoring',
    category: NdtCategory.CONDITION_MONITORING,
    introduction:
      'Industrial workplace and equipment noise monitoring supports occupational safety compliance and machinery anomaly tracking.',
    technicalExplanation:
      'Calibrated sound level measurements assess decibel exposure across plant zones and machinery enclosures.',
    workingPrinciple: 'Calibrated acoustic pressure level measurement across industrial zones.',
    applications: ['Manufacturing floors', 'Compressor and turbine houses', 'Plant safety audits'],
    benefits: ['Supports industrial safety compliance and acoustic hazard control'],
    inspectionProcess: [
      'Zone mapping and instrument calibration',
      'Weighted sound level measurements',
      'Compliance summary report',
    ],
    equipmentInfo: ['Calibrated sound level meter'],
    standards: ['Applicable industrial safety norms'],
    isVerified: false,
    displayOrder: 24,
  },
  {
    code: 'CM-PIPE',
    slug: 'pipeline-thickness-monitoring',
    title: 'Pipeline & Vessel Thickness Monitoring',
    category: NdtCategory.CONDITION_MONITORING,
    introduction:
      'Periodic thickness monitoring tracks corrosion/erosion trends across process pipelines and pressure vessels.',
    technicalExplanation:
      'Scheduled Condition Monitoring Location (CML) ultrasonic thickness surveys calculate corrosion rates and remaining life inputs.',
    workingPrinciple: 'Repeatable CML ultrasonic thickness trending over operating intervals.',
    applications: ['Process pipelines', 'Pressure vessels', 'Refinery and power plant piping'],
    benefits: ['Tracks corrosion progression to schedule timely turnarounds'],
    inspectionProcess: [
      'CML grid registration',
      'Periodic ultrasonic thickness readings',
      'Trend analysis and anomaly escalation',
    ],
    equipmentInfo: ['Calibrated ultrasonic thickness gauges'],
    standards: ['API Standards', 'ASME / ASTM'],
    isVerified: true,
    displayOrder: 25,
  },
  {
    code: 'CM-DRONE',
    slug: 'drone-monitoring',
    title: 'Drone Inspection & Monitoring',
    category: NdtCategory.CONDITION_MONITORING,
    introduction:
      'Aerial drone visual monitoring assists inspection of elevated structures, stacks, roofs, and hard-to-reach industrial assets.',
    technicalExplanation:
      'High-resolution aerial imagery reduces scaffolding requirements for preliminary visual condition surveys of tall structures.',
    workingPrinciple: 'Remote stabilized aerial optical inspection.',
    applications: [
      'Chimneys and flare stacks',
      'Storage tank roofs',
      'Bridges and transmission towers',
    ],
    benefits: ['Improves personnel safety by minimizing working-at-height exposure'],
    inspectionProcess: [
      'Site flight safety and regulatory clearance',
      'Structured aerial visual survey',
      'Annotated defect imagery report',
    ],
    equipmentInfo: ['Visual survey UAV platform (deployed subject to site/regulatory clearances)'],
    standards: ['Applicable aviation and site safety clearances'],
    isVerified: false,
    displayOrder: 26,
  },
  {
    code: 'CM-THERM',
    slug: 'infrared-thermography',
    title: 'Thermography',
    category: NdtCategory.CONDITION_MONITORING,
    introduction:
      'Infrared Thermography detects abnormal thermal signatures in electrical panels, refractory linings, and mechanical systems.',
    technicalExplanation:
      'Non-contact thermal imaging captures surface temperature distributions under normal load to pinpoint loose connections, insulation loss, or overheating components.',
    workingPrinciple: 'Passive infrared radiation imaging for thermal anomaly detection.',
    applications: [
      'Electrical switchgear and transformers',
      'Refractory and boiler walls',
      'Bearing housings',
    ],
    benefits: ['Non-contact live inspection without interrupting plant operations'],
    inspectionProcess: [
      'Emissivity verification and live thermal capture',
      'Hotspot delta-T analysis',
      'Prioritized corrective maintenance report',
    ],
    equipmentInfo: ['Calibrated thermal imaging camera'],
    standards: ['ASNT', 'ASTM'],
    isVerified: false,
    displayOrder: 27,
  },
];

export const SEED_SERVICES: Array<{
  slug: string;
  title: string;
  category: ServiceCategory;
  shortDescription: string;
  fullDescription: string;
  keyOfferings: string[];
  deliverables: string[];
  applicableStandards: string[];
  displayOrder: number;
}> = [
  {
    slug: 'level-iii-consultancy',
    title: 'ASNT Level III Consultancy & Technical Support',
    category: ServiceCategory.CONSULTANCY,
    shortDescription:
      'Independent NDT Level III consultancy for inspection planning, written practice review, procedure preparation, and technical audits.',
    fullDescription:
      'Led by experienced ASNT Level III engineering leadership, Malla NDT Pvt. Ltd. supports fabricators, EPC contractors, and asset owners with compliant NDT procedure development, technique sheets, personnel qualification guidance, and technical problem resolution.',
    keyOfferings: [
      'ASNT Level III Consultancy',
      'NDT Procedure & Technique Sheet Preparation',
      'Written Practice & NDT Certification Support',
      'Inspection & Test Plan (ITP) Review',
      'On-site Technical Support & Defect Evaluation',
    ],
    deliverables: [
      'Code-compliant NDT Written Procedures',
      'Method-specific Technique Sheets',
      'Audit & Compliance Readiness Reports',
    ],
    applicableStandards: ['ASNT SNT-TC-1A', 'AWS', 'ASTM', 'API Standards'],
    displayOrder: 1,
  },
  {
    slug: 'third-party-inspection',
    title: 'Third Party Inspection (TPI)',
    category: ServiceCategory.THIRD_PARTY_INSPECTION,
    shortDescription:
      'Unbiased third-party quality surveillance and inspection for fabrication, manufacturing, welding, and pressure equipment.',
    fullDescription:
      'Malla NDT Pvt. Ltd. conducts independent Third Party Inspection across vendor shops and project sites to verify material traceability, welding quality, NDT execution, dimensional accuracy, and final release documentation.',
    keyOfferings: [
      'Fabrication Shop & Site Inspection',
      'Manufacturing Quality Surveillance',
      'Welding Procedure (WPS/PQR) & Welder Qualification Witnessing',
      'Pressure Equipment & Vessel Inspection',
      'Industrial Component Stage & Final Inspection',
    ],
    deliverables: [
      'Stage Inspection & Surveillance Reports',
      'Witnessed Test & Dimensional Verification Dossiers',
      'Inspection Release Notes (IRN)',
    ],
    applicableStandards: ['ASME', 'AWS', 'ASTM', 'IS', 'API Standards'],
    displayOrder: 2,
  },
  {
    slug: 'man-power-supply',
    title: 'Man Power Supply (Qualified and Trained Professionals)',
    category: ServiceCategory.MANPOWER_SUPPLY,
    shortDescription:
      'Deployment of qualified and trained NDT engineers, Level II technicians, and QA/QC inspectors across industrial project sites.',
    fullDescription:
      'Malla NDT Pvt. Ltd. supplies qualified, experienced, and trained NDT & inspection professionals tailored to shutdowns, fabrication yards, power plants, refineries, and infrastructure projects across India.',
    keyOfferings: [
      'Qualified ASNT Level II & Level III NDT Professionals',
      'Trained Ultrasonic, Magnetic Particle, Penetrant & Radiographic Technicians',
      'Welding & Fabrication QA/QC Inspection Engineers',
      'Short-Term Shutdown & Long-Term Site Manpower Deployment',
    ],
    deliverables: [
      'Verified Qualification & Experience Dossiers',
      'Daily Inspection Execution & Progress Reports',
      'AWS, ASME, ASTM & API Compliant Field Documentation',
    ],
    applicableStandards: ['ASNT SNT-TC-1A', 'AWS', 'ASTM', 'API Standards'],
    displayOrder: 3,
  },
  {
    slug: 'other-inspection-engineering-services',
    title: 'Other Specialized Inspection & Engineering Services',
    category: ServiceCategory.OTHER,
    shortDescription:
      'Custom NDT testing, vendor audits, technical manpower support, and project-specific engineering evaluations.',
    fullDescription:
      'For bespoke industrial testing requirements beyond standard NDT methods, Malla NDT Pvt. Ltd. configures project-specific inspection protocols, technical engineering support, and specialized field mobilization.',
    keyOfferings: [
      'Project-Specific NDT Procedure Development',
      'Custom Multi-Method Testing Packages',
      'Shutdown Inspection Coordination',
      'Technical Engineering Consultation',
    ],
    deliverables: ['Customized Inspection & Test Plans', 'Detailed Technical Evaluation Reports'],
    applicableStandards: ['ASNT', 'AWS', 'ASTM', 'IS', 'API Standards'],
    displayOrder: 4,
  },
];

export const SEED_INDUSTRIES: Array<{
  slug: string;
  name: string;
  shortDescription: string;
  overview: string;
  inspectionRequirements: string[];
  verifiedCapabilities: string[];
  clarificationNote?: string;
  displayOrder: number;
}> = [
  {
    slug: 'aerospace',
    name: 'Aerospace',
    shortDescription:
      'High-precision surface and volumetric NDT for critical aerospace components.',
    overview:
      'Aerospace components demand uncompromising flaw sensitivity and strict adherence to inspection procedures.',
    inspectionRequirements: [
      'Crack detection in aluminium and titanium parts',
      'Subsurface discontinuity screening',
      'High-reliability documentation',
    ],
    verifiedCapabilities: [
      'Liquid Penetrant Testing (PT)',
      'Eddy Current Testing (ECT)',
      'Ultrasonic Testing (UT)',
      'Magnetic Particle Testing (MT)',
    ],
    displayOrder: 1,
  },
  {
    slug: 'defence',
    name: 'Defence',
    shortDescription:
      'Quality-assured inspection and training support for defence manufacturing and maintenance.',
    overview:
      'Defence assets and fabrication programs require dependable inspection teams and calibrated NDT workflows.',
    inspectionRequirements: [
      'Weld and forging integrity verification',
      'Material and surface crack screening',
      'NDT personnel training',
    ],
    verifiedCapabilities: [
      'Conventional NDT (UT, MT, PT, VT)',
      'Radiographic & Eddy Current Inspection',
      'SNT-TC-1A Level II Training',
    ],
    displayOrder: 2,
  },
  {
    slug: 'oil-and-gas',
    name: 'Oil and Gas',
    shortDescription: 'Upstream, midstream, and downstream pipeline, vessel, and weld inspection.',
    overview:
      'Oil and gas facilities operate under high pressure and corrosive media, requiring accurate weld and thickness evaluations.',
    inspectionRequirements: [
      'Pipeline girth weld inspection',
      'Pressure vessel corrosion mapping',
      'Tank bottom leak verification',
    ],
    verifiedCapabilities: [
      'UT, RT, MT, PT, UTM, Vacuum Box Testing',
      'PAUT & TOFD Advanced Ultrasonic Testing',
      'Third Party Inspection',
    ],
    displayOrder: 3,
  },
  {
    slug: 'power-plants',
    name: 'Power Plants',
    shortDescription: 'Boiler tube, turbine, header, and high-pressure piping inspection services.',
    overview:
      'Thermal and industrial power plants rely on scheduled outage NDT to prevent forced tube leaks and structural failures.',
    inspectionRequirements: [
      'Boiler and heat exchanger tube integrity',
      'High-pressure steam line weld inspection',
      'Hardness & wall thickness checks',
    ],
    verifiedCapabilities: [
      'UT, PAUT, TOFD, ECT Tube Inspection',
      'UTM, MT, PT, Video Borescope Inspection',
    ],
    displayOrder: 4,
  },
  {
    slug: 'steel-plants',
    name: 'Steel Plants',
    shortDescription: 'Heavy structural, rolling mill, crane girder, and fabrication NDT.',
    overview:
      'Integrated steel plants require rugged on-site inspection for heavy structures, ladles, and plant piping.',
    inspectionRequirements: [
      'Heavy structural weld inspection',
      'Shaft and forging crack detection',
      'Thickness monitoring',
    ],
    verifiedCapabilities: [
      'UT, MT, PT, VT, UTM, Hardness Testing',
      'Third Party Fabrication Inspection',
    ],
    displayOrder: 5,
  },
  {
    slug: 'cement-plants',
    name: 'Cement Plants',
    shortDescription:
      'Kiln shell, mill, silo, and structural concrete NDT for cement manufacturing.',
    overview:
      'Cement plants combine heavy rotating mechanical equipment with tall reinforced concrete silos and structures.',
    inspectionRequirements: [
      'Kiln tyre/shell weld and crack inspection',
      'Silo and structural concrete health testing',
      'Thickness monitoring',
    ],
    verifiedCapabilities: ['UT, MT, PT, UTM', 'Civil NDT (UPV, Rebound Hammer, Cover Meter)'],
    displayOrder: 6,
  },
  {
    slug: 'refineries',
    name: 'Refineries',
    shortDescription: 'Turnaround, process piping, heat exchanger, and pressure vessel NDT.',
    overview:
      'Refinery turnarounds demand rapid turnaround reporting, multi-method NDT coverage, and strict safety compliance.',
    inspectionRequirements: [
      'Heat exchanger tube ECT',
      'Thick-wall vessel weld PAUT/TOFD',
      'Corrosion thickness monitoring',
    ],
    verifiedCapabilities: [
      'UT, RT, MT, PT, PAUT, TOFD, ECT',
      'Pipeline & Vessel Thickness Monitoring',
    ],
    displayOrder: 7,
  },
  {
    slug: 'railways',
    name: 'Railways',
    shortDescription:
      'Axle, bogie, weld, and bridge structural inspection for rail infrastructure.',
    overview:
      'Railway rolling stock and bridge infrastructure rely on consistent surface and volumetric NDT.',
    inspectionRequirements: [
      'Weld and shaft crack inspection',
      'Bridge concrete and steel evaluation',
    ],
    verifiedCapabilities: ['UT, MT, PT, VT', 'Civil NDT for bridges and culverts'],
    displayOrder: 8,
  },
  {
    slug: 'marine',
    name: 'Marine',
    shortDescription: 'Hull plate thickness gauging, weld NDT, and marine structural assessment.',
    overview:
      'Marine vessels and coastal structures face continuous seawater corrosion requiring reliable UTM and weld inspection.',
    inspectionRequirements: [
      'Hull and bulkhead UTM surveys',
      'Shaft and rudder crack inspection',
      'Coastal concrete corrosion surveys',
    ],
    verifiedCapabilities: ['UTM, UT, MT, PT, VT', 'Half-Cell Potential & Civil NDT'],
    displayOrder: 9,
  },
  {
    slug: 'mining',
    name: 'Mining',
    shortDescription: 'Heavy earthmoving, crusher, conveyor structure, and plant equipment NDT.',
    overview:
      'Mining operations subject structural welds, shafts, and plant machinery to severe cyclic loading.',
    inspectionRequirements: [
      'Structural boom and chassis crack checks',
      'Shaft and gear forging inspection',
    ],
    verifiedCapabilities: ['MT, PT, UT, VT, Hardness Testing'],
    displayOrder: 10,
  },
  {
    slug: 'heavy-engineering',
    name: 'Heavy Engineering',
    shortDescription:
      'Fabrication shop NDT, stage inspection, and third-party quality surveillance.',
    overview:
      'Heavy engineering workshops require code-compliant weld examination from raw plate check through final release.',
    inspectionRequirements: [
      'Plate lamination checks',
      'Welded assembly UT/RT/MT/PT',
      'Dimensional & TPI sign-off',
    ],
    verifiedCapabilities: [
      'UT, RT, MT, PT, VT, PAUT, TOFD',
      'Third Party Inspection & Level III Consultancy',
    ],
    displayOrder: 11,
  },
  {
    slug: 'infrastructure',
    name: 'Infrastructure',
    shortDescription:
      'Non-destructive testing for bridges, highways, metro, and public infrastructure.',
    overview:
      'Public infrastructure assets benefit from combined steel weld NDT and non-destructive concrete diagnostics.',
    inspectionRequirements: [
      'Bridge girder weld inspection',
      'Concrete strength and cover verification',
    ],
    verifiedCapabilities: [
      'UT, MT, PT, VT',
      'UPV, Rebound Hammer, Cover Meter, Half-Cell Potential',
    ],
    displayOrder: 12,
  },
  {
    slug: 'civil-engineering',
    name: 'Civil Engineering',
    shortDescription:
      'Structural health assessment, concrete quality testing, and reinforcement diagnostics.',
    overview:
      'Civil NDT evaluates concrete uniformity, internal voids, rebar placement, and corrosion risk without structural damage.',
    inspectionRequirements: [
      'In-situ concrete homogeneity',
      'Rebar cover and corrosion risk mapping',
    ],
    verifiedCapabilities: [
      'UPV, Rebound Hammer, Half-Cell Potential, Rebar Locator, Structural Condition Assessment',
    ],
    displayOrder: 13,
  },
  {
    slug: 'stability',
    name: 'Stability & Structural Assessment',
    shortDescription:
      'NDT diagnostic inputs supporting structural stability and fitness evaluations.',
    overview:
      'Provides field non-destructive concrete and steel inspection data to assist authorized structural engineers during stability evaluations.',
    inspectionRequirements: [
      'Non-destructive structural condition data',
      'Concrete and steel thickness/integrity measurements',
    ],
    verifiedCapabilities: [
      'Civil NDT (UPV, Rebound Hammer, Cover Meter, Half-Cell)',
      'Steel Thickness & Weld NDT',
    ],
    clarificationNote:
      'Pending management confirmation: scope covers NDT diagnostic data supporting structural stability assessments performed in coordination with licensed structural engineers.',
    displayOrder: 14,
  },
  {
    slug: 'third-party-inspection',
    name: 'Third Party Inspection (TPI)',
    shortDescription:
      'Independent inspection and vendor surveillance across fabrication and manufacturing.',
    overview:
      'Impartial stage-wise inspection ensuring manufactured equipment and welded structures satisfy project codes and specifications.',
    inspectionRequirements: [
      'Material verification',
      'Welding & NDT witnessing',
      'Final release inspection',
    ],
    verifiedCapabilities: ['Fabrication, Manufacturing, Welding & Pressure Equipment TPI'],
    displayOrder: 15,
  },
];

export const SEED_TEAM: Array<{
  fullName: string;
  designation: string;
  department: string;
  category: TeamCategory;
  qualifications: string[];
  certifications: string[];
  experienceYears?: number;
  expertise: string[];
  bio: string;
  displayOrder: number;
  isVerified: boolean;
  isPublished: boolean;
}> = [
  {
    fullName: 'Mr. Abinash Behera',
    designation: 'Director',
    department: 'Executive & Level III Technical Leadership',
    category: TeamCategory.LEADERSHIP,
    qualifications: ['B.Tech'],
    certifications: ['ASNT Level III (UT, MT, PT, RT, ECT)'],
    experienceYears: 20,
    expertise: [
      'Aerospace industry',
      'Oil and Gas',
      'Powerplant',
      'Mining',
      'NDT inspection',
      'NDT training',
      'Level III consultancy',
    ],
    bio: 'Director and ASNT Level III specialist across UT, MT, PT, RT, and ECT with over 20 years of industrial NDT inspection, training, and Level III consultancy experience.',
    displayOrder: 1,
    isVerified: false, // Flagged for management confirmation before public publishing
    isPublished: true,
  },
  {
    fullName: 'Mr. Suryakanta Malla',
    designation: 'Operations Director',
    department: 'Operations & Field Inspection',
    category: TeamCategory.LEADERSHIP,
    qualifications: ['B.Tech'],
    certifications: ['SNT-TC-1A Level II (UT, MT, PT, RT, ECT)', 'AWS Inspection Practices'],
    expertise: ['Fabrication', 'Oil and Gas', 'Powerplant', 'Mining', 'NDT inspection'],
    bio: 'Operations Director overseeing pan-India field inspection execution, fabrication quality surveillance, and multi-sector NDT operations.',
    displayOrder: 2,
    isVerified: false,
    isPublished: true,
  },
  {
    fullName: 'Mr. Gouranga Behera',
    designation: 'Technical Head',
    department: 'Technical Advisory & Civil/Mechanical NDT',
    category: TeamCategory.LEADERSHIP,
    qualifications: ['B.Tech'],
    certifications: ['Retired Employee – HAL'],
    expertise: ['Aerospace industry', 'Mining', 'Mechanical NDT', 'Civil NDT'],
    bio: 'Technical Head bringing aerospace manufacturing background (Retired Employee – HAL) to mechanical and civil NDT methodologies.',
    displayOrder: 3,
    isVerified: false,
    isPublished: true,
  },
];

export const SEED_TRAINING_COURSES = [
  {
    code: 'UT-L2',
    slug: 'ultrasonic-testing-level-ii',
    title: 'Ultrasonic Testing (UT) — Level II',
    methodCode: 'UT',
    level: 'Level II',
    authorizationBasis:
      'Employer-based / SNT-TC-1A aligned training program (verify authorization scope)',
    summary:
      'Comprehensive theoretical and hands-on Ultrasonic Testing Level II training covering calibration, flaw detection, thickness measurement, and weld evaluation.',
    durationDays: 10,
    theoryHours: 40,
    practicalHours: 40,
    eligibilityCriteria: ['Diploma / B.Tech / Science Graduate or relevant industrial experience'],
    syllabusModules: [
      {
        title: 'Ultrasonic Physics & Wave Modes',
        topics: ['Longitudinal, shear, and surface waves', 'Acoustic impedance and attenuation'],
      },
      {
        title: 'Equipment & Calibration',
        topics: ['Flaw detectors, probes, wedges', 'IIW V1/V2 calibration and DAC curves'],
      },
      {
        title: 'Weld & Forging Inspection',
        topics: ['Angle beam weld scanning', 'Discontinuity sizing and reporting'],
      },
    ],
    examinationNote:
      'Course registration does not automatically guarantee certification; qualification requires passing general, specific, and practical examinations per applicable written practice.',
    isPublished: true,
  },
  {
    code: 'MT-L2',
    slug: 'magnetic-particle-testing-level-ii',
    title: 'Magnetic Particle Testing (MT) — Level II',
    methodCode: 'MT',
    level: 'Level II',
    authorizationBasis: 'Employer-based / SNT-TC-1A aligned training program',
    summary:
      'Practical and theoretical Level II training for surface and near-surface defect detection in ferromagnetic welds, castings, and shafts.',
    durationDays: 5,
    theoryHours: 16,
    practicalHours: 24,
    eligibilityCriteria: ['10+2 / ITI / Diploma / Engineering Degree'],
    syllabusModules: [
      {
        title: 'Magnetism Principles',
        topics: ['Flux leakage, AC/DC magnetization', 'Visible and fluorescent techniques'],
      },
      {
        title: 'Practical Testing & Evaluation',
        topics: ['Yoke testing, pie gauge, Ketos ring', 'Demagnetization and reporting'],
      },
    ],
    examinationNote:
      'Course registration does not automatically guarantee certification; qualification requires passing prescribed theory and practical evaluations.',
    isPublished: true,
  },
  {
    code: 'PT-L2',
    slug: 'liquid-penetrant-testing-level-ii',
    title: 'Liquid Penetrant Testing (PT) — Level II',
    methodCode: 'PT',
    level: 'Level II',
    authorizationBasis: 'Employer-based / SNT-TC-1A aligned training program',
    summary:
      'Level II training on visible and fluorescent penetrant methods for open surface discontinuities in metallic and non-metallic parts.',
    durationDays: 4,
    theoryHours: 12,
    practicalHours: 20,
    eligibilityCriteria: ['10+2 / ITI / Diploma / Engineering Degree'],
    syllabusModules: [
      {
        title: 'Penetrant Principles & Methods',
        topics: ['Capillary action, dwell times', 'Solvent-removable & water-washable systems'],
      },
      {
        title: 'Inspection & Acceptance',
        topics: ['Developer application, sensitivity checks', 'Interpretation and reporting'],
      },
    ],
    examinationNote:
      'Course registration does not automatically guarantee certification; qualification requires passing prescribed theory and practical evaluations.',
    isPublished: true,
  },
  {
    code: 'RT-L2',
    slug: 'radiographic-testing-level-ii',
    title: 'Radiographic Testing (RT) — Level II',
    methodCode: 'RT',
    level: 'Level II',
    authorizationBasis: 'Employer-based / SNT-TC-1A aligned training program',
    summary:
      'Level II Radiographic Testing training covering radiation physics, exposure calculations, IQI sensitivity, safety principles, and weld film interpretation.',
    durationDays: 10,
    theoryHours: 40,
    practicalHours: 40,
    eligibilityCriteria: ['Diploma / B.Tech / Science Graduate'],
    syllabusModules: [
      {
        title: 'Radiation Physics & Safety',
        topics: ['X-ray & Gamma principles', 'ALARA and radiation protection'],
      },
      {
        title: 'Exposure & Film Interpretation',
        topics: ['Geometric unsharpness, IQIs', 'Weld defect identification on radiographs'],
      },
    ],
    examinationNote:
      'Course registration does not automatically guarantee certification; regulatory radiation safety compliance and formal examinations apply.',
    isPublished: true,
  },
  {
    code: 'ECT-L2',
    slug: 'eddy-current-testing-level-ii',
    title: 'Eddy Current Testing (ECT) — Level II',
    methodCode: 'ECT',
    level: 'Level II',
    authorizationBasis: 'Employer-based / SNT-TC-1A aligned training program',
    summary:
      'Level II electromagnetic inspection training covering impedance plane analysis, surface crack detection, and heat exchanger tube testing fundamentals.',
    durationDays: 8,
    theoryHours: 32,
    practicalHours: 32,
    eligibilityCriteria: ['Diploma / B.Tech / Science Graduate'],
    syllabusModules: [
      {
        title: 'Electromagnetic Induction',
        topics: ['Skin depth, lift-off, phase angle', 'Impedance plane representation'],
      },
      {
        title: 'Probes & Tube Inspection',
        topics: ['Surface probes & bobbin probes', 'Calibration tubes and signal evaluation'],
      },
    ],
    examinationNote:
      'Course registration does not automatically guarantee certification; qualification requires passing prescribed theory and practical evaluations.',
    isPublished: true,
  },
];

export const SEED_CLIENTS = [
  'HAL',
  'NTPC',
  'DRDO',
  'Indian Navy',
  'Indian Coast Guard',
  'ONGC',
  'Indian Railway',
  'Falcon India Ltd.',
  'JSW',
  'TATA',
];

export const SEED_GALLERY_ITEMS: Array<{
  title: string;
  slug: string;
  category: GalleryCategory;
  description: string;
  imageUrl: string;
  location: string;
  tags: string[];
  isFeatured: boolean;
  displayOrder: number;
  isPublished?: boolean;
}> = [
  {
    title: 'Hands-On Ultrasonic & Magnetic Particle NDT Training Session',
    slug: 'ndt-training-laboratory-session',
    category: GalleryCategory.TRAINING,
    description:
      'Candidates practicing ultrasonic flaw detection and magnetic particle weld examination on industrial pipe specimens under instructor supervision.',
    imageUrl: '/assets/images/gallery/training-lab.jpg',
    location: 'Kujang Training Center, Jagatsinghapur, Orissa',
    tags: ['Training', 'UT Level II', 'MT Level II', 'Practical Lab'],
    isFeatured: true,
    displayOrder: 1,
    isPublished: true,
  },
  {
    title: 'Calibrated NDT Inspection Instruments & Reference Blocks',
    slug: 'calibrated-ndt-machines-and-probes',
    category: GalleryCategory.MACHINES,
    description:
      'Precision ultrasonic flaw detector, phased array probe assembly, electromagnetic yoke, IIW V1 calibration block, and digital thickness gauge.',
    imageUrl: '/assets/images/gallery/ndt-machines.jpg',
    location: 'Malla NDT Equipment Lab',
    tags: ['Machines', 'UT', 'PAUT', 'MT Yoke', 'Calibration'],
    isFeatured: false,
    displayOrder: 2,
    isPublished: false,
  },
  {
    title: 'Industrial NDT Technical Seminar & Safety Workshop',
    slug: 'industrial-ndt-technical-seminar',
    category: GalleryCategory.EVENTS,
    description:
      'Technical knowledge-sharing seminar and industrial inspection safety briefing for engineering teams.',
    imageUrl: '/assets/images/gallery/industrial-event.jpg',
    location: 'India',
    tags: ['Events', 'Seminar', 'Safety Briefing'],
    isFeatured: true,
    displayOrder: 3,
  },
  {
    title: 'On-Site Pipeline & Storage Tank Thickness Inspection',
    slug: 'field-pipeline-thickness-inspection-service',
    category: GalleryCategory.SERVICES,
    description:
      'Field NDT engineers executing ultrasonic thickness measurement and corrosion monitoring on process pipelines and storage tanks.',
    imageUrl: '/assets/images/gallery/field-inspection-service.jpg',
    location: 'PAN India Site Operations',
    tags: ['Services', 'UTM', 'Pipeline Inspection', 'Field NDT'],
    isFeatured: true,
    displayOrder: 4,
  },
];
