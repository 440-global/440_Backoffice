import React from 'react'

export const metadata = {
  title: "Pricing Markups",
};

const MarkupLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div>
      { children }
    </div>
  )
}

export default MarkupLayout
