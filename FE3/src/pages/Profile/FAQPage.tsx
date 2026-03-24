import React from 'react'
import AccountLayout from '@/components/AccountLayout/AccountLayout'
import FAQ from './FAQ'

const FAQPage: React.FC = () => {
  return (
    <AccountLayout activeTab="faq">
      <FAQ />
    </AccountLayout>
  )
}

export default FAQPage
