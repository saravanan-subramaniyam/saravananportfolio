import type { IconType } from 'react-icons'
import type { LucideIcon } from 'lucide-react'
import { FlaskConical, Theater } from 'lucide-react'
import { SiApachemaven, SiCucumber, SiGithub, SiJira, SiOpenjdk, SiPostman, SiSelenium, SiTestinglibrary } from 'react-icons/si'
import { Database, Layers } from 'lucide-react'

/* ------------------------------------------------------------------
   EDIT HERE. Contact links are left empty on purpose: add your own and
   they appear automatically. Nothing is shown for an empty value.
------------------------------------------------------------------- */
export const profile = {
  name: 'Saravanan S',
  title: 'Software Test Engineer',
  subtitle: 'Java | Selenium | Automation Testing | API Testing',
  email: 'saravanansubramaniyam17@gmail.com',
  linkedin: 'https://www.linkedin.com/in/saravanan-s-b9b90027aadd',
  github: 'https://github.com/saravanan-subramaniyam',
  location: 'Coimbatore, Tamil Nadu, India',
  resumeFile: '/Saravanan_S_Resume.pdf', // put your PDF in /public with this name
}

export const navLinks = [
  { id: 'home', label: 'Home' },
  { id: 'about', label: 'About' },
  { id: 'skills', label: 'Skills' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'contact', label: 'Contact' },
]

export const about = [
  'I am a Software Test Engineer with 2 years of project experience in manual and automation testing. My work covers web application testing, test case design, automation scripting, functional testing and regression testing.',
  'I build maintainable Selenium frameworks in Java using TestNG, Cucumber BDD, data-driven testing and the Page Object Model, and I validate backend behaviour with API testing in Postman.',
  'I am currently learning Playwright, and I am looking for a QA automation role where I can improve release quality and grow my framework design skills.',
]

type Skill = { name: string; note: string; icon?: IconType; lucide?: LucideIcon }
export const skills: Skill[] = [
  { name: 'Core Java', note: 'OOP Concepts, collections, exceptions', icon: SiOpenjdk },
  { name: 'Selenium WebDriver', note: 'Web UI automation', icon: SiSelenium },
  { name: 'TestNG', note: 'Test runner and reporting', icon: SiTestinglibrary },
  { name: 'Cucumber BDD', note: 'Gherkin feature files', icon: SiCucumber },
  { name: 'Data-Driven Testing', note: 'Parameterised test data', lucide: Database },
  { name: 'Page Object Model', note: 'Maintainable page layers', lucide: Layers },
  { name: 'API Testing, Postman', note: 'Requests and assertions', icon: SiPostman },
  { name: 'Maven', note: 'Build and dependencies', icon: SiApachemaven },
  { name: 'GitHub', note: 'Version control', icon: SiGithub },
  { name: 'JIRA', note: 'Defect tracking', icon: SiJira },
  { name: 'Playwright', note: 'Currently learning', lucide: Theater },
]

export const experience = {
  role: 'Test Engineer',
  company: 'Versuche Technologies',
  summary: 'Manual and automation testing on web applications as part of project teams.',
  points: [
    'Designed and executed test cases for web application features',
    'Performed functional and regression testing across releases',
    'Wrote automation scripts with Java and Selenium WebDriver',
    'Logged and tracked defects in JIRA',
  ],
}

export const projects = [
  {
    title: 'Banking Domain Project',
    description: 'Web banking application covering customer-facing workflows. Testing focused on correctness of account and transaction flows.',
    responsibilities: ['Test case design and execution', 'Functional and regression testing', 'Selenium automation of core flows', 'Defect reporting in JIRA'],
    tech: ['Java', 'Selenium', 'TestNG', 'JIRA'],
  },
  {
    title: 'ERP – Enterprise Resource Planning',
    description: 'ERP application testing focused on business workflows, data accuracy and role-based access control across modules.',
    responsibilities: [
      'Functional testing of ERP modules',
      'Business workflow and end-to-end validation',
      'Role-based access and data accuracy checks',
      'Regression testing and defect tracking',
    ],
    tech: ['Manual Testing', 'Functional Testing', 'Regression Testing', 'JIRA'],
  },
  {
    title: 'Finance Application',
    description: 'Finance application with data-heavy screens and calculations. Automation reduced repeated manual regression effort.',
    responsibilities: ['Data-driven automation scripts', 'Page Object Model framework', 'Cucumber BDD scenarios', 'Maven-based execution'],
    tech: ['Java', 'Cucumber', 'Maven', 'GitHub'],
  },
]

/* Add a real repository URL to `github` to turn a card into a link. */
export const showcase: { title: string; text: string; github?: string; icon: LucideIcon | IconType }[] = [
  { title: 'Selenium Automation Scripts', text: 'Browser test scripts in Java for login, forms, navigation and validations.', icon: SiSelenium },
  { title: 'TestNG Framework', text: 'Annotations, groups, assertions, parallel runs and HTML reports.', icon: SiTestinglibrary },
  { title: 'Data-Driven Testing', text: 'Test data kept outside the scripts and fed through data providers.', icon: Database },
  { title: 'POM Framework', text: 'Page classes with locators and actions, separated from test logic.', icon: Layers },
  { title: 'API Testing using Postman', text: 'Collections with requests, status checks and response assertions.', icon: SiPostman },
  { title: 'Sample Test Cases', text: 'Test cases with steps, expected results and traceability.', icon: FlaskConical },
]
