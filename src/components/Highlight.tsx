import { Fragment } from 'react'

/** Keywords that get emphasised in body copy. Longest phrases first so they win over shorter ones. */
const KEYWORDS = [
  'manual and automation testing', 'Automation Testing', 'Manual Testing', 'Regression Testing', 'Functional Testing',
  'API Testing', 'Banking Domain', 'Cucumber BDD', 'Page Object Model', 'Selenium', 'Java', 'TestNG', 'Postman',
].sort((a, b) => b.length - a.length)

const pattern = new RegExp(`\\b(${KEYWORDS.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'gi')

export default function Highlight({ text }: { text: string }) {
  const parts = text.split(pattern)
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? <strong key={i} className="kw">{part}</strong> : <Fragment key={i}>{part}</Fragment>,
      )}
    </>
  )
}
