/**
 * Curriculum data for Educar
 * Countries, exam bodies, grade levels, and subjects
 */

export type Country = {
    code: string;
    name: string;
    flag: string;
    examBodies: string[];
};

export type ExamBody = {
    id: string;
    name: string;
    fullName: string;
    grades: string[];
    subjects: string[];
};

export const COUNTRIES: Country[] = [
    { code: 'NG', name: 'Nigeria', flag: '🇳🇬', examBodies: ['WAEC', 'NECO', 'JAMB'] },
    { code: 'GH', name: 'Ghana', flag: '🇬🇭', examBodies: ['WAEC', 'BECE'] },
    { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', examBodies: ['GCSE', 'A-Level', 'IB'] },
    { code: 'US', name: 'United States', flag: '🇺🇸', examBodies: ['AP', 'SAT', 'ACT'] },
    { code: 'KE', name: 'Kenya', flag: '🇰🇪', examBodies: ['KCSE', 'KCPE'] },
    { code: 'ZA', name: 'South Africa', flag: '🇿🇦', examBodies: ['NSC', 'IEB'] },
    { code: 'IN', name: 'India', flag: '🇮🇳', examBodies: ['CBSE', 'ICSE', 'IB'] },
    { code: 'CA', name: 'Canada', flag: '🇨🇦', examBodies: ['Provincial', 'IB', 'AP'] },
    { code: 'AU', name: 'Australia', flag: '🇦🇺', examBodies: ['ATAR', 'IB', 'VCE'] },
    { code: 'SL', name: 'Sierra Leone', flag: '🇸🇱', examBodies: ['WAEC', 'BECE'] },
    { code: 'GM', name: 'Gambia', flag: '🇬🇲', examBodies: ['WAEC'] },
    { code: 'CM', name: 'Cameroon', flag: '🇨🇲', examBodies: ['GCE', 'BEPC'] },
    { code: 'TZ', name: 'Tanzania', flag: '🇹🇿', examBodies: ['NECTA'] },
    { code: 'UG', name: 'Uganda', flag: '🇺🇬', examBodies: ['UNEB'] },
    { code: 'AE', name: 'UAE', flag: '🇦🇪', examBodies: ['MOE', 'IB', 'GCSE', 'A-Level'] },
];

export const EXAM_BODIES: Record<string, ExamBody> = {
    WAEC: {
        id: 'WAEC',
        name: 'WAEC',
        fullName: 'West African Examinations Council',
        grades: ['SS1', 'SS2', 'SS3'],
        subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature in English', 'Further Mathematics', 'Agricultural Science', 'Geography', 'Accounting', 'Commerce', 'Civic Education', 'Computer Studies', 'History', 'French'],
    },
    NECO: {
        id: 'NECO',
        name: 'NECO',
        fullName: 'National Examinations Council',
        grades: ['SS1', 'SS2', 'SS3'],
        subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature in English', 'Further Mathematics', 'Agricultural Science', 'Geography'],
    },
    JAMB: {
        id: 'JAMB',
        name: 'JAMB',
        fullName: 'Joint Admissions & Matriculation Board',
        grades: ['Post-Secondary'],
        subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Government', 'Literature in English', 'Geography', 'Accounting', 'Commerce'],
    },
    GCSE: {
        id: 'GCSE',
        name: 'GCSE',
        fullName: 'General Certificate of Secondary Education',
        grades: ['Year 10', 'Year 11'],
        subjects: ['Mathematics', 'English Language', 'English Literature', 'Physics', 'Chemistry', 'Biology', 'Combined Science', 'Geography', 'History', 'Computer Science', 'French', 'Spanish', 'Art & Design', 'Business Studies'],
    },
    'A-Level': {
        id: 'A-Level',
        name: 'A-Level',
        fullName: 'Advanced Level',
        grades: ['Year 12', 'Year 13'],
        subjects: ['Mathematics', 'Further Mathematics', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Psychology', 'English Literature', 'History', 'Geography', 'Computer Science', 'Law', 'Business Studies', 'Sociology'],
    },
    IB: {
        id: 'IB',
        name: 'IB',
        fullName: 'International Baccalaureate',
        grades: ['IB1', 'IB2'],
        subjects: ['Mathematics AA HL', 'Mathematics AI SL', 'Physics', 'Chemistry', 'Biology', 'Economics', 'English A', 'History', 'Geography', 'Computer Science', 'Psychology', 'Visual Arts'],
    },
    AP: {
        id: 'AP',
        name: 'AP',
        fullName: 'Advanced Placement',
        grades: ['Grade 11', 'Grade 12'],
        subjects: ['AP Calculus AB', 'AP Calculus BC', 'AP Physics 1', 'AP Physics 2', 'AP Chemistry', 'AP Biology', 'AP English Language', 'AP English Literature', 'AP US History', 'AP World History', 'AP Computer Science A', 'AP Psychology', 'AP Economics'],
    },
    SAT: {
        id: 'SAT',
        name: 'SAT',
        fullName: 'Scholastic Assessment Test',
        grades: ['Grade 11', 'Grade 12'],
        subjects: ['SAT Math', 'SAT Reading & Writing'],
    },
    ACT: {
        id: 'ACT',
        name: 'ACT',
        fullName: 'American College Testing',
        grades: ['Grade 11', 'Grade 12'],
        subjects: ['ACT Math', 'ACT English', 'ACT Reading', 'ACT Science'],
    },
    KCSE: {
        id: 'KCSE',
        name: 'KCSE',
        fullName: 'Kenya Certificate of Secondary Education',
        grades: ['Form 1', 'Form 2', 'Form 3', 'Form 4'],
        subjects: ['Mathematics', 'English', 'Kiswahili', 'Physics', 'Chemistry', 'Biology', 'Geography', 'History', 'Business Studies', 'Agriculture', 'Computer Studies'],
    },
    KCPE: {
        id: 'KCPE',
        name: 'KCPE',
        fullName: 'Kenya Certificate of Primary Education',
        grades: ['Grade 6', 'Grade 7', 'Grade 8'],
        subjects: ['Mathematics', 'English', 'Kiswahili', 'Science', 'Social Studies'],
    },
    NSC: {
        id: 'NSC',
        name: 'NSC',
        fullName: 'National Senior Certificate',
        grades: ['Grade 10', 'Grade 11', 'Grade 12'],
        subjects: ['Mathematics', 'Mathematical Literacy', 'Physical Sciences', 'Life Sciences', 'English Home Language', 'Accounting', 'Business Studies', 'Economics', 'Geography', 'History', 'Life Orientation', 'Computer Applications Technology'],
    },
    IEB: {
        id: 'IEB',
        name: 'IEB',
        fullName: 'Independent Examinations Board',
        grades: ['Grade 10', 'Grade 11', 'Grade 12'],
        subjects: ['Mathematics', 'Physical Sciences', 'Life Sciences', 'English Home Language', 'Accounting', 'Business Studies', 'Information Technology'],
    },
    CBSE: {
        id: 'CBSE',
        name: 'CBSE',
        fullName: 'Central Board of Secondary Education',
        grades: ['Class 9', 'Class 10', 'Class 11', 'Class 12'],
        subjects: ['Mathematics', 'Science', 'Social Science', 'English', 'Hindi', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Economics', 'Business Studies', 'Accountancy'],
    },
    ICSE: {
        id: 'ICSE',
        name: 'ICSE',
        fullName: 'Indian Certificate of Secondary Education',
        grades: ['Class 9', 'Class 10'],
        subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'History & Civics', 'Geography', 'Computer Applications'],
    },
    BECE: {
        id: 'BECE',
        name: 'BECE',
        fullName: 'Basic Education Certificate Examination',
        grades: ['JHS 1', 'JHS 2', 'JHS 3'],
        subjects: ['Mathematics', 'English Language', 'Integrated Science', 'Social Studies', 'French', 'ICT'],
    },
    GCE: {
        id: 'GCE',
        name: 'GCE',
        fullName: 'General Certificate of Education',
        grades: ['Form 5', 'Lower Sixth', 'Upper Sixth'],
        subjects: ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English Language', 'French', 'Economics', 'Geography', 'History', 'Computer Science'],
    },
    BEPC: {
        id: 'BEPC',
        name: 'BEPC',
        fullName: 'Brevet d\'Études du Premier Cycle',
        grades: ['3ème'],
        subjects: ['Mathématiques', 'Sciences Physiques', 'Sciences Naturelles', 'Français', 'Anglais', 'Histoire-Géographie'],
    },
    NECTA: {
        id: 'NECTA',
        name: 'NECTA',
        fullName: 'National Examinations Council of Tanzania',
        grades: ['Form 1', 'Form 2', 'Form 3', 'Form 4'],
        subjects: ['Mathematics', 'English', 'Kiswahili', 'Physics', 'Chemistry', 'Biology', 'Geography', 'History', 'Civics', 'Commerce'],
    },
    UNEB: {
        id: 'UNEB',
        name: 'UNEB',
        fullName: 'Uganda National Examinations Board',
        grades: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'],
        subjects: ['Mathematics', 'English Language', 'Physics', 'Chemistry', 'Biology', 'Geography', 'History', 'Economics', 'Agriculture', 'Computer Studies'],
    },
    Provincial: {
        id: 'Provincial',
        name: 'Provincial',
        fullName: 'Provincial Curriculum',
        grades: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
        subjects: ['Mathematics', 'English', 'French', 'Physics', 'Chemistry', 'Biology', 'Social Studies', 'Computer Science'],
    },
    ATAR: {
        id: 'ATAR',
        name: 'ATAR',
        fullName: 'Australian Tertiary Admission Rank',
        grades: ['Year 11', 'Year 12'],
        subjects: ['Mathematics', 'English', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Legal Studies', 'History', 'Geography'],
    },
    VCE: {
        id: 'VCE',
        name: 'VCE',
        fullName: 'Victorian Certificate of Education',
        grades: ['Year 11', 'Year 12'],
        subjects: ['Mathematical Methods', 'Specialist Mathematics', 'English', 'Physics', 'Chemistry', 'Biology', 'Economics', 'Legal Studies', 'History'],
    },
    MOE: {
        id: 'MOE',
        name: 'MOE',
        fullName: 'Ministry of Education (UAE)',
        grades: ['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
        subjects: ['Mathematics', 'English', 'Arabic', 'Physics', 'Chemistry', 'Biology', 'Computer Science', 'Business Studies'],
    },
};
