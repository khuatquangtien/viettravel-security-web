"""
=============================================================================
ĐỒ ÁN MÔN HỌC: TRỰC QUAN HOÁ DỮ LIỆU (DATA VISUALIZATION)
Đề tài: Phân tích và trực quan hóa dữ liệu du lịch Việt Nam
Công nghệ: Python, Pandas, NumPy, Matplotlib, Seaborn, Streamlit
=============================================================================
"""

import streamlit as st
import pandas as pd
import numpy as np
import matplotlib.pyplot as plt
import seaborn as sns
import os

from data_loader import (
    load_and_process_tour_data,
    load_and_process_transport_data,
    load_review_data,
)

# 1. Cấu hình trang Streamlit
st.set_page_config(
    page_title="Phân Tích Dữ Liệu Du Lịch Việt Nam",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded",
)

# Thiết lập phong cách hiển thị biểu đồ chuẩn Seaborn & Matplotlib
sns.set_theme(style="whitegrid", font="sans-serif")
plt.rcParams["font.family"] = "sans-serif"
plt.rcParams["figure.autolayout"] = True

# Màu sắc thương hiệu
PRIMARY_COLOR = "#1e40af"
ACCENT_COLOR = "#0284c7"
SUCCESS_COLOR = "#10b981"
WARNING_COLOR = "#f59e0b"
DANGER_COLOR = "#ef4444"

# 2. Tải và xử lý dữ liệu với cơ chế Caching của Streamlit
@st.cache_data(ttl=60)
def load_all_datasets():
    tours_df = load_and_process_tour_data()
    transports_df = load_and_process_transport_data()
    reviews_df = load_review_data()
    return tours_df, transports_df, reviews_df


tours_raw, transports_raw, reviews_raw = load_all_datasets()

# 3. SIDEBAR: Bộ lọc tương tác (Interactivity & Filtering)
st.sidebar.image(
    "https://images.unsplash.com/photo-1528127269322-539801943592?w=600&auto=format&fit=crop",
    caption="Du lịch Việt Nam - Vẻ đẹp bất tận",
)
st.sidebar.title("BỘ LỌC DỮ LIỆU")
st.sidebar.markdown("---")

# Bộ lọc Vùng miền
regions = ["Tất cả vùng miền"] + sorted(tours_raw["region"].unique().tolist())
selected_region = st.sidebar.selectbox("📍 Chọn Vùng Miền:", regions)

# Bộ lọc Địa điểm tham quan
if selected_region != "Tất cả vùng miền":
    available_dests = sorted(
        tours_raw[tours_raw["region"] == selected_region]["destination"].unique().tolist()
    )
else:
    available_dests = sorted(tours_raw["destination"].unique().tolist())

selected_dests = st.sidebar.multiselect(
    "🏖️ Chọn Điểm Đến Cụ Thể:",
    available_dests,
    default=available_dests[:6] if len(available_dests) > 6 else available_dests,
)

# Bộ lọc Trạng thái đơn đặt
statuses = tours_raw["status"].unique().tolist()
selected_statuses = st.sidebar.multiselect(
    "📋 Trạng Thái Đơn Đặt:", statuses, default=statuses
)

# Bộ lọc Tháng
months = sorted(tours_raw["month"].unique().tolist())
selected_month_range = st.sidebar.slider(
    "📅 Khoảng Thời Gian (Tháng):",
    min_value=int(min(months)),
    max_value=int(max(months)),
    value=(int(min(months)), int(max(months))),
)

# Áp dụng bộ lọc lên DataFrame
filtered_tours = tours_raw[
    (tours_raw["status"].isin(selected_statuses))
    & (tours_raw["destination"].isin(selected_dests))
    & (tours_raw["month"] >= selected_month_range[0])
    & (tours_raw["month"] <= selected_month_range[1])
]

if selected_region != "Tất cả vùng miền":
    filtered_tours = filtered_tours[filtered_tours["region"] == selected_region]

st.sidebar.markdown("---")
st.sidebar.info(
    """
    **ĐỒ ÁN MÔN HỌC:**  
    *Trực Quan Hóa Dữ Liệu*  
    **Bộ công cụ:**  
    • Python 3.12  
    • Pandas, NumPy  
    • Matplotlib, Seaborn  
    • Streamlit Framework
    """
)

# 4. TIÊU ĐỀ CHÍNH & TỔNG QUAN HỆ THỐNG
st.title("HỆ THỐNG PHÂN TÍCH VÀ TRỰC QUAN HÓA DỮ LIỆU DU LỊCH VIỆT NAM")
st.markdown(
    """
    *Ứng dụng Dashboard phân tích đa chiều về lượng khách du lịch, doanh thu lữ hành, địa điểm tham quan và xu hướng mùa vụ theo thời gian.*
    """
)
st.markdown("---")

# 5. CÁC CHỈ SỐ KPI CHÍNH (METRIC CARDS DÙNG NUMPY TÍNH TOÁN)
total_revenue = filtered_tours["revenue"].sum()
total_revenue_million = total_revenue / 1_000_000
total_bookings = len(filtered_tours)
successful_bookings = filtered_tours["is_successful"].sum()
conversion_rate = (
    (successful_bookings / total_bookings * 100) if total_bookings > 0 else 0
)

# Doanh thu trung bình mỗi lượt đặt bằng NumPy
avg_price_per_booking = (
    np.mean(filtered_tours[filtered_tours["is_successful"]]["price"]) / 1_000_000
    if successful_bookings > 0
    else 0
)

kpi1, kpi2, kpi3, kpi4 = st.columns(4)
with kpi1:
    st.metric(
        label="💰 Tổng Doanh Thu Thực Nhận",
        value=f"{total_revenue_million:,.1f} Tr VNĐ",
        delta=f"{len(filtered_tours)} lượt giao dịch",
    )
with kpi2:
    st.metric(
        label="👥 Lượng Khách Đặt Vé",
        value=f"{total_bookings} lượt",
        delta=f"Hoàn thành: {conversion_rate:.1f}%",
    )
with kpi3:
    st.metric(
        label="🏷️ Giá Trị TB / Lượt Đặt",
        value=f"{avg_price_per_booking:.2f} Tr VNĐ",
        delta="Tính trên đơn thành công",
    )
with kpi4:
    avg_rating = reviews_raw["rating"].mean() if not reviews_raw.empty else 5.0
    st.metric(
        label="⭐ Điểm Đánh Giá TB",
        value=f"{avg_rating:.1f} / 5.0",
        delta="Chất lượng phục vụ cao",
    )

st.write("")

# 6. PHÂN CHIA CÁC TAB NỘI DUNG NGHIỆP VỤ
tab1, tab2, tab3, tab4 = st.tabs(
    [
        "📈 Xu Hướng Doanh Thu & Mùa Vụ",
        "🏖️ Phân Tích Địa Điểm Du Lịch",
        "✈️ Phương Tiện & Vé Máy Bay",
        "📋 Dữ Liệu Chi Tiết & Khai Phá (EDA)",
    ]
)

# =============================================================================
# TAB 1: PHÂN TÍCH XU HƯỚNG THỜI GIAN & MÙA VỤ
# =============================================================================
with tab1:
    st.subheader("📊 Phân Tích Chuỗi Thời Gian (Time-Series & Seasonality Analysis)")
    st.markdown(
        "Mô hình hóa mối quan hệ giữa **Doanh thu du lịch** và **Lượng khách đặt vé** qua các tháng trong năm 2026."
    )

    if filtered_tours.empty:
        st.warning("Không có dữ liệu trong khoảng thời gian hoặc bộ lọc đã chọn.")
    else:
        # Nhóm dữ liệu theo tháng bằng Pandas
        monthly_data = (
            filtered_tours.groupby("month_label")
            .agg(
                total_revenue_million=("revenue_million", "sum"),
                total_bookings=("booking_id", "count"),
                successful_bookings=("is_successful", "sum"),
            )
            .reindex([f"Tháng {m:02d}" for m in range(1, 12)])
            .dropna()
            .reset_index()
        )

        # Biểu đồ Matplotlib kết hợp Seaborn: 2 Trục Tung (Dual-Axis)
        fig, ax1 = plt.subplots(figsize=(12, 5))

        # Trục 1: Doanh thu (Bar Plot / Area)
        sns.barplot(
            data=monthly_data,
            x="month_label",
            y="total_revenue_million",
            ax=ax1,
            color="#3b82f6",
            alpha=0.75,
            edgecolor="#1d4ed8",
        )
        ax1.set_ylabel("Doanh Thu (Triệu VNĐ)", color="#1d4ed8", fontsize=12, fontweight="bold")
        ax1.set_xlabel("Thời Gian (Tháng)", fontsize=11, fontweight="bold")
        ax1.tick_params(axis="y", labelcolor="#1d4ed8")
        ax1.set_title(
            "Xu Hướng Doanh Thu và Lượng Khách Du Lịch Qua Các Tháng",
            fontsize=14,
            fontweight="bold",
            pad=15,
        )

        # Trục 2: Lượng khách (Line Plot)
        ax2 = ax1.twinx()
        sns.lineplot(
            data=monthly_data,
            x="month_label",
            y="total_bookings",
            ax=ax2,
            color="#ef4444",
            marker="o",
            linewidth=2.5,
            markersize=8,
            label="Lượng khách",
        )
        ax2.set_ylabel("Số Lượng Khách Đặt Vé", color="#ef4444", fontsize=12, fontweight="bold")
        ax2.tick_params(axis="y", labelcolor="#ef4444")
        ax2.grid(False)

        st.pyplot(fig)
        plt.close()

        # Phần 2: Heatmap mùa vụ giữa Vùng miền x Các tháng
        st.write("")
        st.subheader("🔥 Bản Đồ Nhiệt Mùa Vụ (Seasonality Heatmap)")
        st.markdown(
            "Mật độ lượng khách du lịch tập trung theo từng vùng miền và từng tháng trong năm."
        )

        pivot_table = pd.pivot_table(
            filtered_tours,
            values="booking_id",
            index="region",
            columns="month_label",
            aggfunc="count",
            fill_value=0,
        )

        if not pivot_table.empty:
            fig_heat, ax_heat = plt.subplots(figsize=(11, 4))
            sns.heatmap(
                pivot_table,
                annot=True,
                fmt="d",
                cmap="YlGnBu",
                linewidths=0.5,
                cbar_kws={"label": "Số lượng khách"},
                ax=ax_heat,
            )
            ax_heat.set_title("Mật Độ Lượng Khách: Vùng Miền vs Tháng", fontsize=13, fontweight="bold")
            ax_heat.set_xlabel("")
            ax_heat.set_ylabel("")
            st.pyplot(fig_heat)
            plt.close()

# =============================================================================
# TAB 2: PHÂN TÍCH ĐỊA ĐIỂM DU LỊCH
# =============================================================================
with tab2:
    st.subheader("🏖️ Thống Kê & Xếp Hạng Địa Điểm Du Lịch Việt Nam")

    col_left, col_right = st.columns([3, 2])

    with col_left:
        # Top điểm đến thu hút khách nhất
        dest_stats = (
            filtered_tours.groupby("destination")
            .agg(
                luong_khach=("booking_id", "count"),
                doanh_thu=("revenue_million", "sum"),
            )
            .sort_values(by="luong_khach", ascending=True)
            .reset_index()
        )

        fig_dest, ax_dest = plt.subplots(figsize=(8, 6))
        bars = sns.barplot(
            data=dest_stats,
            y="destination",
            x="luong_khach",
            palette="Blues_r",
            ax=ax_dest,
        )
        ax_dest.set_title("Top Điểm Đến Thu Hút Lượng Khách Cao Nhất", fontsize=13, fontweight="bold")
        ax_dest.set_xlabel("Số lượt vé đặt", fontsize=11)
        ax_dest.set_ylabel("")

        # Hiển thị số liệu trên thanh bar
        for bar in bars.patches:
            val = int(bar.get_width())
            if val > 0:
                ax_dest.text(
                    bar.get_width() + 0.3,
                    bar.get_y() + bar.get_height() / 2,
                    f"{val} vé",
                    va="center",
                    fontsize=10,
                    fontweight="bold",
                )

        st.pyplot(fig_dest)
        plt.close()

    with col_right:
        # Thị phần lượt khách theo vùng miền (Pie chart)
        region_counts = filtered_tours["region"].value_counts()
        if not region_counts.empty:
            fig_pie, ax_pie = plt.subplots(figsize=(6, 6))
            colors = ["#2563eb", "#10b981", "#f59e0b", "#8b5cf6"]
            ax_pie.pie(
                region_counts,
                labels=region_counts.index,
                autopct="%1.1f%%",
                startangle=140,
                colors=colors[: len(region_counts)],
                wedgeprops={"edgecolor": "white", "linewidth": 2},
                textprops={"fontsize": 11, "fontweight": "bold"},
            )
            ax_pie.set_title("Cơ Cấu Thị Phần Khách Theo Vùng Miền", fontsize=13, fontweight="bold")
            st.pyplot(fig_pie)
            plt.close()

    # Biểu đồ Hộp (Seaborn Boxplot) phân tích phân bố giá vé theo vùng
    st.write("")
    st.subheader("📦 Phân Tích Phân Bố Giá Tour Theo Vùng (Boxplot Analysis)")
    st.markdown(
        "Biểu đồ hộp thể hiện khoảng giá vé, giá trị trung vị (Median) và độ biến thiên giữa các vùng du lịch."
    )

    fig_box, ax_box = plt.subplots(figsize=(10, 4.5))
    sns.boxplot(
        data=filtered_tours,
        x="region",
        y="price_million",
        palette="Set2",
        ax=ax_box,
    )
    sns.stripplot(
        data=filtered_tours,
        x="region",
        y="price_million",
        color="black",
        alpha=0.3,
        jitter=0.2,
        ax=ax_box,
    )
    ax_box.set_title("Phân Bố Đơn Giá Tour Theo Từng Vùng Địa Lý", fontsize=13, fontweight="bold")
    ax_box.set_xlabel("Vùng Miền", fontsize=11, fontweight="bold")
    ax_box.set_ylabel("Giá Tour (Triệu VNĐ)", fontsize=11, fontweight="bold")
    st.pyplot(fig_box)
    plt.close()

# =============================================================================
# TAB 3: PHƯƠNG TIỆN & VÉ MÁY BAY
# =============================================================================
with tab3:
    st.subheader("✈️ Phân Tích Dữ Liệu Phương Tiện Di Chuyển (Transport Analytics)")
    st.markdown(
        "Khảo sát mảng vận chuyển lữ hành: **Vé Máy Bay**, **Tàu Hỏa Bắc Nam** và **Xe Khách Limousine**."
    )

    if transports_raw.empty:
        st.info("Chưa có dữ liệu phương tiện di chuyển.")
    else:
        col_t1, col_t2 = st.columns(2)

        with col_t1:
            # Doanh thu theo loại phương tiện
            trans_revenue = (
                transports_raw.groupby("transport_name")["revenue_million"]
                .sum()
                .reset_index()
            )
            fig_tr1, ax_tr1 = plt.subplots(figsize=(7, 4.5))
            sns.barplot(
                data=trans_revenue,
                x="transport_name",
                y="revenue_million",
                palette=["#0284c7", "#16a34a", "#ea580c"],
                ax=ax_tr1,
            )
            ax_tr1.set_title("Doanh Thu Theo Loại Hình Phương Tiện", fontsize=12, fontweight="bold")
            ax_tr1.set_xlabel("")
            ax_tr1.set_ylabel("Doanh thu (Triệu VNĐ)", fontsize=11)
            for p in ax_tr1.patches:
                val = p.get_height()
                ax_tr1.annotate(
                    f"{val:.1f} tr",
                    (p.get_x() + p.get_width() / 2.0, val),
                    ha="center",
                    va="center",
                    fontsize=10,
                    fontweight="bold",
                    xytext=(0, 6),
                    textcoords="offset points",
                )
            st.pyplot(fig_tr1)
            plt.close()

        with col_t2:
            # Thị phần lượt đặt vé phương tiện
            fig_tr2, ax_tr2 = plt.subplots(figsize=(7, 4.5))
            tr_counts = transports_raw["transport_name"].value_counts()
            ax_tr2.pie(
                tr_counts,
                labels=tr_counts.index,
                autopct="%1.1f%%",
                colors=["#38bdf8", "#4ade80", "#fb923c"],
                startangle=90,
                wedgeprops={"edgecolor": "white", "linewidth": 2},
                textprops={"fontsize": 11, "fontweight": "bold"},
            )
            ax_tr2.set_title("Thị Phần Lượt Đặt Theo Phương Tiện", fontsize=12, fontweight="bold")
            st.pyplot(fig_tr2)
            plt.close()

        # Bảng các chuyến bay/tàu phổ biến
        st.write("")
        st.markdown("##### 🛫 Danh sách chuyến đi & hãng vận hành nổi bật:")
        st.dataframe(
            transports_raw[
                [
                    "booking_id",
                    "passenger_name",
                    "transport_name",
                    "operator",
                    "trip_code",
                    "origin",
                    "destination",
                    "seat_number",
                    "departure_time",
                    "total_price",
                ]
            ].rename(
                columns={
                    "booking_id": "Mã vé",
                    "passenger_name": "Hành khách",
                    "transport_name": "Loại",
                    "operator": "Hãng vận hành",
                    "trip_code": "Mã chuyến",
                    "origin": "Điểm đi",
                    "destination": "Điểm đến",
                    "seat_number": "Số ghế",
                    "departure_time": "Giờ đi",
                    "total_price": "Giá vé (VNĐ)",
                }
            ),
            use_container_width=True,
        )

# =============================================================================
# TAB 4: KHAI PHÁ DỮ LIỆU & BÁO CÁO (EDA)
# =============================================================================
with tab4:
    st.subheader("📋 Khai Phá Dữ Liệu Khách Hàng & Thống Kê Mô Tả (EDA)")
    st.markdown(
        "Bảng tổng hợp dữ liệu chi tiết phục vụ kiểm chứng thống kê toán học bằng thư viện **NumPy** và **Pandas**."
    )

    col_stat1, col_stat2 = st.columns([1, 1])

    with col_stat1:
        st.markdown("##### 🧮 Thống kê mô tả giá vé tour (Pandas & NumPy):")
        stats_df = (
            filtered_tours["price"]
            .describe()
            .to_frame()
            .rename(
                index={
                    "count": "Số lượng bản ghi (Count)",
                    "mean": "Giá trị trung bình (Mean)",
                    "std": "Độ lệch chuẩn (Std Dev)",
                    "min": "Giá vé thấp nhất (Min)",
                    "25%": "Phân vị 25% (Q1)",
                    "50%": "Trung vị - Phân vị 50% (Median)",
                    "75%": "Phân vị 75% (Q3)",
                    "max": "Giá vé cao nhất (Max)",
                }
            )
        )
        stats_df["price"] = stats_df["price"].apply(lambda x: f"{x:,.0f} đ")
        st.table(stats_df)

    with col_stat2:
        st.markdown("##### ⭐ Phân bố điểm đánh giá của khách hàng (Reviews):")
        fig_rev, ax_rev = plt.subplots(figsize=(6, 4))
        sns.countplot(
            data=reviews_raw,
            x="rating",
            palette="YlOrRd",
            ax=ax_rev,
        )
        ax_rev.set_title("Phân Phối Điểm Sao Đánh Giá (1 - 5 Sao)", fontsize=12, fontweight="bold")
        ax_rev.set_xlabel("Số sao đánh giá", fontsize=10)
        ax_rev.set_ylabel("Số lượng đánh giá", fontsize=10)
        st.pyplot(fig_rev)
        plt.close()

    # Bảng dữ liệu hoàn chỉnh
    st.write("")
    st.markdown("##### 📑 Bảng dữ liệu giao dịch chi tiết:")
    display_cols = [
        "booking_id",
        "customer_name",
        "tour_title",
        "destination",
        "region",
        "booking_date",
        "status",
        "price",
        "credit_card",
    ]
    st.dataframe(
        filtered_tours[display_cols].rename(
            columns={
                "booking_id": "Mã Đơn",
                "customer_name": "Khách Hàng",
                "tour_title": "Tên Tour",
                "destination": "Điểm Đến",
                "region": "Vùng Miền",
                "booking_date": "Ngày Đặt",
                "status": "Trạng Thái",
                "price": "Đơn Giá (VNĐ)",
                "credit_card": "Thanh Toán",
            }
        ),
        use_container_width=True,
    )

    # Nút tải dữ liệu về máy dạng CSV
    csv_data = filtered_tours.to_csv(index=False, encoding="utf-8-sig")
    st.download_button(
        label="📥 Tải xuống dữ liệu đã lọc (.CSV)",
        data=csv_data,
        file_name="dulich_vietnam_filtered.csv",
        mime="text/csv",
    )
