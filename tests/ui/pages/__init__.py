"""Page Object Model (POM) definitions for Smart Campus Web UI."""

from tests.ui.pages.base_page import BasePage
from tests.ui.pages.overview_page import OverviewPage
from tests.ui.pages.new_request_page import NewRequestPage
from tests.ui.pages.request_detail_page import RequestDetailPage
from tests.ui.pages.campus_map_page import CampusMapPage
from tests.ui.pages.history_page import HistoryPage
from tests.ui.pages.modules_page import ModulesPage

__all__ = [
    "BasePage",
    "OverviewPage",
    "NewRequestPage",
    "RequestDetailPage",
    "CampusMapPage",
    "HistoryPage",
    "ModulesPage",
]

