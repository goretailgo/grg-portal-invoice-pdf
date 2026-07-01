# -*- coding: utf-8 -*-
{
    'name': 'GRG Portal Invoice HTML to PDF',
    'version': '19.0.1.0.0',
    'summary': 'Download the customer portal invoice HTML preview as a PDF (client-side).',
    'category': 'Accounting/Accounting',
    'author': 'GoRetailGo',
    'website': 'https://github.com/goretailgo',
    'license': 'LGPL-3',
    'depends': ['account', 'portal'],
    'data': [
        'views/portal_templates.xml',
    ],
    'assets': {
        'web.assets_frontend': [
            'grg_portal_invoice_pdf/static/src/js/portal_invoice_pdf.js',
        ],
    },
    'installable': True,
    'application': False,
    'auto_install': False,
}
