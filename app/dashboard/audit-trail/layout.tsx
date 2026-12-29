import React from 'react'

export const metadata = {
  title: "Audit Trail",
};

const AuditTrailLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div>
      { children }
    </div>
  )
}

export default AuditTrailLayout
