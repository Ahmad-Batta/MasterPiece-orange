import { getCourseCredits } from './courseCredits.js';

// Advisory placement based on the six HU study-plan trees. The catalog remains the
// source of course details, prerequisites, and completion rules. University-wide
// requirements shown in the trees are not part of this catalog.
const yearCodes = [
  `cpp_intro cpp_lab discrete calculus1 statistics java1 java1_lab logic linear
   management1 finance1 accounting1 microeconomics1 physics1 physics1_lab
   ds_computing data_science_fundamentals`,
  `data_structures software calculus2 physics2 java2 java2_lab vb vb_lab web web_lab
   network org os theory database database_lab algorithm_design
   se_visual_programming se_advanced_oop ai_fundamentals
   spm ecommerce e_marketing e_services cyber_principles ds_advanced_programming
   digital_image_processing advanced_web gui python
   programming_languages multimedia simulation`,
  `numerical architecture ai data_mining analysis security database_advance warehouse
   mis ir information_security business_database_management knowledge_management
   decision_support sme_support business_intelligence cloud_computing
   machine_learning deep_learning big_data data_engineering robot_programming hpc
   network_threats security_protocols db_security_admin cryptography
   ethical_hacking ethical_hacking_lab network_monitoring algorithms wireless_mobile
   network_security internet_protocols wireless mobile_development
   advanced_database ds_warehouse ai_applications its computer_graphics
   operations_research iot_security cloud_applications data_science_ai
   software_ethics_security se_web uml software_documentation
   requirements_engineering software_design software_testing
   software_maintenance software_metrics intrusion_protection cloud_security
   time_series smart_cities business_data_analysis data_privacy
   data_science_tools`,
  `field_training graduation_project1 graduation_project2 intelligent_mobile_robots
   computer_vision nlp_text_mining erp digital_forensics digital_forensics_lab
   steganography ecommerce_security parallel software_quality
   special_ds special_bit special_cis special_cs special_cyber special_se
   research_methods malware`,
];

const baseYear = new Map();
yearCodes.forEach((codes, index) => {
  codes.trim().split(/\s+/).forEach((code) => baseYear.set(code, index + 1));
});

// The trees sequence these subjects differently between specializations.
// Advanced options stay visible as options; they do not become requirements.
const majorOverrides = {
  DS_AI: { robot_programming: 4, hpc: 4, data_engineering: 4 },
  BIT: { business_intelligence: 4, analysis: 4, cloud_computing: 4, knowledge_management: 4, ai_applications: 4 },
  CIS: { warehouse: 4, ir: 4, database_advance: 4, mis: 4, network_security: 4, internet_protocols: 4 },
  CS: { org: 3, os: 3, network: 3, database: 3, analysis: 4, security: 4, architecture: 4, parallel: 4, network_security: 4, operations_research: 4 },
  CYBER: { cryptography: 4, ethical_hacking: 4 },
  SE: { software_testing: 4, software_documentation: 4, requirements_engineering: 4, software_design: 4, software_metrics: 4, mobile_development: 4 },
};

// Four three-credit specialization elective slots appear in the HU trees.
// These hours represent choices, not the sum of every available option.
export const requiredElectiveCreditsByYear = [0, 3, 3, 6];

export function organizeStudyPlanYears(courses, majorCode) {
  const byCode = new Map(courses.map((course) => [course.code, course]));
  const assigned = new Map();

  function yearFor(code, visiting = new Set()) {
    if (assigned.has(code)) return assigned.get(code);
    if (visiting.has(code)) return 0;
    const course = byCode.get(code);
    if (!course || !baseYear.has(code)) return 0;

    const next = new Set(visiting);
    next.add(code);
    let year = majorOverrides[majorCode]?.[code] || baseYear.get(code);
    for (const prerequisite of course.prerequisites || []) {
      if (!byCode.has(prerequisite)) continue;
      year = Math.max(year, yearFor(prerequisite, next));
    }
    if (Number(course.min_credit_hours || 0) >= 80) year = 4;
    assigned.set(code, year);
    return year;
  }

  const years = [[], [], [], []];
  const missing = [];
  for (const course of courses) {
    const year = yearFor(course.code);
    if (year < 1 || year > 4) missing.push(course.code);
    else years[year - 1].push(course);
  }

  return {
    years,
    missing,
    requiredHours: years.map((items, index) => {
      const mandatoryHours = items
        .filter((course) => course.type !== 'major_elective')
        .reduce((total, course) => total + getCourseCredits(course), 0);
      return mandatoryHours + requiredElectiveCreditsByYear[index];
    }),
  };
}
